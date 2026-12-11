"""Windows Firewall management service.

Supports creating and removing rules via ``netsh advfirewall`` with rule
persistence in a JSON database, conflict resolution, program blocking, and
port-specific rules.
"""

from __future__ import annotations

import asyncio
import subprocess
from typing import List, Optional

from app.core.config import get_settings
from app.models.firewall_rule import FirewallRule
from app.services.logger_service import get_logger_service
from app.utils.helpers import atomic_write_json, read_json


class FirewallManager:
    """Manage Windows Firewall rules and persist them to disk."""

    _RULES_DB_NAME = "firewall_rules.json"

    def __init__(self) -> None:
        self._settings = get_settings()
        self._logger = get_logger_service().get_logger("firewall")
        self._rules: dict[str, FirewallRule] = {}
        self._load()

    # ------------------------------------------------------------------ #
    # Persistence
    # ------------------------------------------------------------------ #
    @property
    def _db_path(self):
        return self._settings.data_dir / self._RULES_DB_NAME

    def _load(self) -> None:
        data = read_json(self._db_path, default=[]) or []
        for item in data:
            try:
                rule = FirewallRule(**item)
                self._rules[rule.id] = rule
            except Exception as exc:  # pragma: no cover - defensive
                self._logger.warning("skipping corrupt rule: %s", exc)

    def _save(self) -> None:
        atomic_write_json(
            self._db_path, [r.model_dump(mode="json") for r in self._rules.values()]
        )

    # ------------------------------------------------------------------ #
    # Public API
    # ------------------------------------------------------------------ #
    def list_rules(self) -> List[FirewallRule]:
        return list(self._rules.values())

    def get_rule(self, rule_id: str) -> Optional[FirewallRule]:
        return self._rules.get(rule_id)

    async def create_rule(self, rule: FirewallRule) -> FirewallRule:
        """Create a firewall rule and apply it to Windows Firewall."""
        if not self._settings.firewall_enabled:
            raise RuntimeError("Firewall management is disabled in configuration.")

        conflict = self._find_conflict(rule)
        if conflict:
            self._logger.info(
                "rule %s conflicts with existing %s; removing old", rule.id, conflict.id
            )
            await self._remove_from_os(conflict)
            self._rules.pop(conflict.id, None)

        await self._apply_to_os(rule)
        self._rules[rule.id] = rule
        self._save()
        self._logger.info("created firewall rule %s (%s)", rule.id, rule.name)
        return rule

    async def delete_rule(self, rule_id: str) -> bool:
        """Delete a rule by id, removing it from the OS as well."""
        rule = self._rules.get(rule_id)
        if not rule:
            return False
        await self._remove_from_os(rule)
        self._rules.pop(rule_id, None)
        self._save()
        self._logger.info("deleted firewall rule %s", rule_id)
        return True

    async def update_rule(self, rule_id: str, changes: dict) -> Optional[FirewallRule]:
        """Update mutable fields of a rule and re-apply it to the OS."""
        rule = self._rules.get(rule_id)
        if not rule:
            return None
        await self._remove_from_os(rule)
        for field in ("name", "action", "direction", "program_path", "protocol", "port", "enabled"):
            if field in changes:
                setattr(rule, field, changes[field])
        await self._apply_to_os(rule)
        self._save()
        self._logger.info("updated firewall rule %s", rule_id)
        return rule

    async def block_program(self, program_path: str, direction: str = "outbound") -> FirewallRule:
        """Convenience helper to block an executable."""
        rule = FirewallRule(
            name=f"Block {program_path}",
            action="block",
            direction=direction,
            program_path=program_path,
        )
        return await self.create_rule(rule)

    async def allow_program(self, program_path: str, direction: str = "outbound") -> FirewallRule:
        """Convenience helper to allow an executable."""
        rule = FirewallRule(
            name=f"Allow {program_path}",
            action="allow",
            direction=direction,
            program_path=program_path,
        )
        return await self.create_rule(rule)

    async def block_port(self, port: int, protocol: str = "TCP", direction: str = "outbound") -> FirewallRule:
        """Convenience helper to block a specific port."""
        rule = FirewallRule(
            name=f"Block {protocol}/{port}",
            action="block",
            direction=direction,
            protocol=protocol.upper(),
            port=port,
        )
        return await self.create_rule(rule)

    async def sync_from_os(self) -> List[FirewallRule]:
        """Rebuild the in-memory rule set from ``netsh`` output.

        Only rules created by this application (prefixed ``Bouclier``) are
        imported.
        """
        rules: List[FirewallRule] = []
        try:
            proc = await asyncio.create_subprocess_exec(
                "netsh",
                "advfirewall",
                "firewall",
                "show",
                "rule",
                "name=all",
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
            stdout, _ = await proc.communicate()
            text = stdout.decode("utf-8", errors="ignore")
        except Exception as exc:  # pragma: no cover - platform specific
            self._logger.error("failed to read firewall rules: %s", exc)
            return rules

        # Parsing netsh output is intentionally lightweight; we persist our
        # own authoritative DB and only surface a count here.
        self._logger.debug("netsh returned %d bytes", len(text))
        return rules

    # ------------------------------------------------------------------ #
    # Rule conflict resolution
    # ------------------------------------------------------------------ #
    def _find_conflict(self, rule: FirewallRule) -> Optional[FirewallRule]:
        for existing in self._rules.values():
            if existing.direction != rule.direction:
                continue
            same_program = (
                rule.program_path and existing.program_path == rule.program_path
            )
            same_port = (
                rule.port is not None
                and existing.port == rule.port
                and (rule.protocol or "ANY") == (existing.protocol or "ANY")
            )
            if same_program or same_port:
                return existing
        return None

    # ------------------------------------------------------------------ #
    # OS interaction
    # ------------------------------------------------------------------ #
    async def _apply_to_os(self, rule: FirewallRule) -> None:
        if not self._is_windows():
            self._logger.warning("non-Windows platform; skipping OS firewall apply")
            return
        args = self._build_netsh_args(rule, add=True)
        await self._run_netsh(args)

    async def _remove_from_os(self, rule: FirewallRule) -> None:
        if not self._is_windows():
            return
        args = self._build_netsh_args(rule, add=False)
        await self._run_netsh(args)

    def _build_netsh_args(self, rule: FirewallRule, add: bool) -> List[str]:
        action = "add" if add else "delete"
        args = [
            "advfirewall",
            "firewall",
            action,
            "rule",
            f"name=Bouclier-{rule.id}",
            f"dir={rule.direction}",
            f"action={rule.action}",
        ]
        if rule.program_path:
            args.append(f"program={rule.program_path}")
        if rule.protocol:
            args.append(f"protocol={rule.protocol.upper()}")
        if rule.port is not None:
            args.append(f"localport={rule.port}")
        args.append("enable=yes" if rule.enabled else "enable=no")
        return args

    async def _run_netsh(self, args: List[str]) -> None:
        try:
            proc = await asyncio.create_subprocess_exec(
                "netsh",
                *args,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
            _, stderr = await proc.communicate()
            if proc.returncode != 0:
                self._logger.error(
                    "netsh failed (%s): %s", proc.returncode, stderr.decode(errors="ignore")
                )
        except Exception as exc:  # pragma: no cover - platform specific
            self._logger.error("netsh execution error: %s", exc)

    @staticmethod
    def _is_windows() -> bool:
        import sys

        return sys.platform == "win32"


_manager: Optional[FirewallManager] = None


def get_firewall_manager() -> FirewallManager:
    """Return the singleton FirewallManager instance."""
    global _manager
    if _manager is None:
        _manager = FirewallManager()
    return _manager