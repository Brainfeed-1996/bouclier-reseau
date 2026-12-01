"""Windows security helpers: admin elevation detection and privileges."""

from __future__ import annotations

import ctypes
import sys
from typing import Optional

from app.core.config import get_settings


def is_admin() -> bool:
    """Return True if the current process has administrator privileges.

    Uses the Windows shell API ``IsUserAnAdmin``. On non-Windows platforms
    this returns ``os.geteuid() == 0`` as a best-effort fallback.
    """
    if sys.platform == "win32":
        try:
            return bool(ctypes.windll.shell32.IsUserAnAdmin())
        except Exception:
            return False
    try:
        import os

        return os.geteuid() == 0  # type: ignore[attr-defined]
    except Exception:
        return False


def enable_privilege(privilege: str) -> bool:
    """Enable a named Windows privilege for the current process token.

    Returns True on success. Silently returns False on unsupported platforms.
    """
    if sys.platform != "win32":
        return False

    advapi32 = ctypes.windll.advapi32
    kernel32 = ctypes.windll.kernel32

    # Constants
    TOKEN_ADJUST_PRIVILEGES = 0x0020
    TOKEN_QUERY = 0x0008
    SE_PRIVILEGE_ENABLED = 0x0002

    class LUID(ctypes.Structure):
        _fields_ = [("LowPart", ctypes.c_uint32), ("HighPart", ctypes.c_int32)]

    class LUID_AND_ATTRIBUTES(ctypes.Structure):
        _fields_ = [("Luid", LUID), ("Attributes", ctypes.c_uint32)]

    class TOKEN_PRIVILEGES(ctypes.Structure):
        _fields_ = [
            ("PrivilegeCount", ctypes.c_uint32),
            ("Privileges", LUID_AND_ATTRIBUTES * 1),
        ]

    handle = ctypes.c_void_p()
    if not advapi32.OpenProcessToken(
        kernel32.GetCurrentProcess(), TOKEN_ADJUST_PRIVILEGES | TOKEN_QUERY, ctypes.byref(handle)
    ):
        return False

    luid = LUID()
    if not advapi32.LookupPrivilegeValueW(None, privilege, ctypes.byref(luid)):
        kernel32.CloseHandle(handle)
        return False

    tp = TOKEN_PRIVILEGES()
    tp.PrivilegeCount = 1
    tp.Privileges[0].Luid = luid
    tp.Privileges[0].Attributes = SE_PRIVILEGE_ENABLED

    success = bool(
        advapi32.AdjustTokenPrivileges(handle, False, ctypes.byref(tp), 0, None, None)
    )
    kernel32.CloseHandle(handle)
    return success


def ensure_security() -> Optional[str]:
    """Verify admin requirements and enable key privileges.

    Returns an error message string if a hard requirement is unmet, otherwise
    ``None``.
    """
    settings = get_settings()

    if settings.require_admin and not is_admin():
        return (
            "Administrator privileges are required to manage the firewall and "
            "quarantine processes. Please relaunch as Administrator."
        )

    if sys.platform == "win32":
        enable_privilege("SeDebugPrivilege")
        enable_privilege("SeShutdownPrivilege")

    return None