import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Check,
  X,
  Trash2,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Clock,
  Shield,
  Wifi,
  Lock,
  Unlock,
  FileText,
  Download,
  Volume2,
  VolumeX,
  Settings,
  Plus,
  Minus,
  Eye,
  EyeOff,
  Copy,
  AlertTriangle,
  Info,
  Circle,
  Square,
  Minimize2,
  Maximize2,
  Zap,
  Server,
  HardDrive,
  Monitor,
  Globe,
  Link,
  Key,
  Mail,
  Bell as BellIcon,
  MoreHorizontal,
  CheckCheck,
  RefreshCw,
  ArrowUpDown,
  BarChart3,
  Key as KeyIcon,
} from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Badge,
  Button,
  Input,
  Select,
  Switch,
  Modal,
  Table,
  ChartContainer,
  LineChartComponent,
  AreaChartComponent,
  BarChartComponent,
  PieChartComponent,
  Tabs,
  Tooltip,
  PageLoader,
} from "@/components/ui";
import { useAlerts as useAlertsContext, useApp } from "@/context/AppContext";
import { useAlerts } from "@/hooks/useAlerts";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useTranslation } from "@/hooks/useTranslation";
import { useToast } from "@/hooks/useToast";
import {
  formatRelativeTime,
  formatDate,
  formatNumber,
} from "@/utils/formatters";
import type { Alert, AlertSeverity, AlertAction } from "@/types";
import { api } from "@/utils/api";

type FilterSeverity = AlertSeverity | "all";
type FilterType = Alert["type"] | "all";
type SortField = "timestamp" | "severity" | "type" | "source";
type SortDirection = "asc" | "desc";
type ViewMode = "list" | "comfortable" | "compact";
type ActiveTab = "feed" | "stats" | "rules";

interface FilterState {
  search: string;
  severities: FilterSeverity[];
  types: FilterType[];
  dateRange: { from: Date | null; to: Date | null };
  onlyUnacknowledged: boolean;
}

interface SortState {
  field: SortField;
  direction: SortDirection;
}

interface AlertDetailModalProps {
  alert: Alert | null;
  isOpen: boolean;
  onClose: () => void;
  onAcknowledge: (id: string) => void;
  onDismiss: (id: string) => void;
  onAction: (action: AlertAction, alert: Alert) => void;
}

interface BulkActionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  visibleAlerts: Alert[];
  onAcknowledgeAll: () => void;
  onAcknowledgeBySeverity: (severity: AlertSeverity) => void;
  onExport: (format: "csv" | "json") => void;
}

interface AlertRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SEVERITY_KEYS: Record<AlertSeverity, "critical" | "high" | "info"> = {
  critical: "critical",
  warning: "high",
  info: "info",
};

const TYPE_ICONS: Record<Alert["type"], React.ReactNode> = {
  connection: <Wifi className="w-4 h-4" />,
  firewall: <Shield className="w-4 h-4" />,
  quarantine: <Lock className="w-4 h-4" />,
  system: <Server className="w-4 h-4" />,
  network: <Globe className="w-4 h-4" />,
  threat: <AlertTriangle className="w-4 h-4" />,
};

const TYPE_KEYS: Record<
  Alert["type"],
  "network" | "firewall" | "quarantine" | "system" | "traffic" | "threat"
> = {
  connection: "network",
  firewall: "firewall",
  quarantine: "quarantine",
  system: "system",
  network: "traffic",
  threat: "threat",
};

const allSeverities: FilterSeverity[] = ["all", "critical", "warning", "info"];
const allTypes: FilterType[] = [
  "all",
  "connection",
  "firewall",
  "quarantine",
  "system",
  "network",
  "threat",
];

const ACTION_DESCRIPTIONS: Record<string, string> = {
  acknowledge: "Acquitte l'alerte pour indiquer qu'elle a été prise en compte.",
  block_process: "Bloque le processus concerné en créant une règle de pare-feu sortante.",
  allow_process: "Autorise le processus concerné en créant une règle de pare-feu sortante.",
  view_network: "Ouvre la vue réseau pour examiner les connexions liées.",
  view_quarantine: "Ouvre la quarantaine pour examiner les fichiers isolés.",
};

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

function createSampleAlert(): Alert {
  return {
    id: "sample-alert",
    type: "threat",
    severity: "critical",
    title: "Exemple d'alerte",
    message:
      "Ceci est une alerte d'exemple utilisée pour prévisualiser la fenêtre de détail lorsqu'aucune alerte réelle n'est disponible.",
    source: "sample",
    timestamp: new Date(),
    acknowledged: false,
    dismissed: false,
    metadata: {
      processName: "sample-process.exe",
      processPath: "C:\\sample\\sample-process.exe",
      remoteAddress: "203.0.113.10",
      localAddress: "192.168.1.10",
    },
    actions: [
      { label: "Acquitter", action: "acknowledge", variant: "primary" },
      { label: "Bloquer le processus", action: "block_process", variant: "danger" },
    ],
  };
}

function SeverityBadge({
  severity,
  size = "sm",
}: {
  severity: AlertSeverity;
  size?: "sm" | "md" | "lg";
}) {
  const { t } = useTranslation();
  const descriptions: Record<AlertSeverity, string> = {
    critical: "Sévérité critique : menace très grave nécessitant une action immédiate.",
    warning: "Sévérité élevée : menace sérieuse à examiner rapidement.",
    info: "Sévérité informative : événement à surveiller, risque faible.",
  };
  return (
    <Tooltip
      title={`Sévérité : ${t(`alerts.filters.severity.${SEVERITY_KEYS[severity]}`)}`}
      description={descriptions[severity]}
    >
      <Badge
        variant={
          severity === "critical"
            ? "danger"
            : severity === "warning"
              ? "warning"
              : "info"
        }
        size={size}
        dot
        pulse={severity === "critical"}
      >
        {t(`alerts.filters.severity.${SEVERITY_KEYS[severity]}`)}
      </Badge>
    </Tooltip>
  );
}

function TypeBadge({ type }: { type: Alert["type"] }) {
  const { t } = useTranslation();
  return (
    <Tooltip
      title="Catégorie d'alerte"
      description="Catégorie de l'événement : connexion, pare-feu, quarantaine, système, réseau ou menace."
    >
      <Badge variant="neutral" size="sm" icon={TYPE_ICONS[type]}>
        {t(`alerts.filters.typeOptions.${TYPE_KEYS[type]}`)}
      </Badge>
    </Tooltip>
  );
}

function RelativeTime({ timestamp }: { timestamp: Date | string }) {
  return (
    <Tooltip content={formatDate(timestamp, "PPpp")}>
      <span className="text-xs text-gray-500 font-mono">
        {formatRelativeTime(timestamp)}
      </span>
    </Tooltip>
  );
}

function ExpandableAlertRow({
  alert,
  index,
  onAcknowledge,
  onDismiss,
  onExpand,
  onViewDetail,
  isExpanded,
  selected,
  onSelect,
  viewMode,
}: {
  alert: Alert;
  index: number;
  onAcknowledge: (id: string) => void;
  onDismiss: (id: string) => void;
  onExpand: (id: string) => void;
  onViewDetail: (id: string) => void;
  isExpanded: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
  viewMode: ViewMode;
}) {
  const { t } = useTranslation();
  const padding =
    viewMode === "compact" ? "p-2" : viewMode === "comfortable" ? "p-4" : "p-3";
  const gap = viewMode === "compact" ? "gap-2" : "gap-3";

  return (
    <motion.div
      key={alert.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.03 }}
      layout
      data-alert-id={alert.id}
    >
      <Card
        variant="glass"
        padding="none"
        className={cn(
          "group relative overflow-hidden transition-all duration-200",
          selected && "ring-1 ring-shield-blue-500/50 bg-shield-blue-500/5",
          alert.severity === "critical" &&
            !alert.acknowledged &&
            "border-l-3 border-shield-red-400 animate-pulse-subtle",
          padding,
        )}
      >
        <div className={cn("flex items-start", gap)}>
          <Tooltip
            title="Sélectionner l'alerte"
            description="Cochez pour sélectionner cette alerte et activer les actions groupées (acquittement, export)."
          >
            <input
              type="checkbox"
              className="w-4 h-4 mt-0.5 shrink-0 rounded border-border-light bg-background-card text-shield-blue-500 focus:ring-shield-blue-500"
              checked={selected}
              onChange={() => onSelect(alert.id)}
              onClick={(e) => e.stopPropagation()}
            />
          </Tooltip>
          <SeverityBadge severity={alert.severity} size="sm" />
          <TypeBadge type={alert.type} />
          <div className="flex-1 min-w-0" onClick={() => onExpand(alert.id)}>
            <div className="flex items-center gap-2">
              <motion.span
                className="text-white font-medium truncate"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
              >
                {alert.title}
              </motion.span>
              {alert.acknowledged && (
                <Tooltip
                  title="Alerte acquittée"
                  description="Cette alerte a déjà été acquittée : elle ne nécessite plus d'action."
                >
                  <Badge
                    variant="success"
                    size="sm"
                    icon={<Check className="w-3 h-3" />}
                  >
                    {t("alerts.row.acknowledged")}
                  </Badge>
                </Tooltip>
              )}
              {!alert.acknowledged && !alert.dismissed && (
                <Tooltip
                  title="Nouvelle alerte"
                  description="Alerte non acquittée et non ignorée : acquittez-la ou ignorez-la après examen."
                >
                  <Badge variant="warning" size="sm" dot pulse>
                    {t("alerts.row.new")}
                  </Badge>
                </Tooltip>
              )}
            </div>
            <motion.p
              className={cn(
                "text-sm text-gray-400 mt-1 truncate",
                viewMode === "compact" && "line-clamp-1",
                viewMode === "comfortable" && "line-clamp-2",
              )}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
            >
              {alert.message}
            </motion.p>
            <div
              className={cn(
                "flex items-center gap-3 mt-1 text-xs text-gray-500",
                viewMode === "compact" && "flex-wrap",
              )}
            >
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <RelativeTime timestamp={alert.timestamp} />
              </span>
              <span className="flex items-center gap-1">
                <Server className="w-3 h-3" />
                {alert.source}
              </span>
              {(() => {
                const processName = alert.metadata?.processName as
                  string | undefined;
                if (!processName) return null;
                return (
                  <span className="flex items-center gap-1">
                    <Monitor className="w-3 h-3" />
                    {processName}
                  </span>
                );
              })()}
              {(() => {
                const remoteAddress = alert.metadata?.remoteAddress as
                  string | undefined;
                if (!remoteAddress) return null;
                return (
                  <span className="flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    {remoteAddress}
                  </span>
                );
              })()}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Tooltip
              title="Acquitter l'alerte"
              description="Marque cette alerte comme acquittée pour indiquer qu'elle a été prise en compte. Désactivé si déjà acquittée."
            >
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("alerts.row.acknowledgeTooltip")}
                disabled={alert.acknowledged}
                onClick={(e) => {
                  e.stopPropagation();
                  onAcknowledge(alert.id);
                }}
              >
                <Check
                  className={cn(
                    "w-4 h-4",
                    alert.acknowledged
                      ? "text-shield-green-400"
                      : "text-gray-500",
                  )}
                />
              </Button>
            </Tooltip>
            <Tooltip
              title="Ignorer l'alerte"
              description="Masque cette alerte du flux sans la marquer comme acquittée. Utile pour les faux positifs."
            >
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("alerts.row.dismissTooltip")}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(alert.id);
                }}
              >
                <X className="w-4 h-4 text-gray-500" />
              </Button>
            </Tooltip>
            <Tooltip
              title="Voir le détail"
              description="Ouvre la fenêtre de détail complète de cette alerte (métadonnées et actions)."
            >
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("alerts.row.expandTooltip")}
                onClick={(e) => {
                  e.stopPropagation();
                  onViewDetail(alert.id);
                }}
              >
                <Eye className="w-4 h-4 text-gray-500" />
              </Button>
            </Tooltip>
            <Tooltip
              title={isExpanded ? "Réduire" : "Développer"}
              description={
                isExpanded
                  ? "Replie le détail de cette alerte pour afficher uniquement l'essentiel."
                  : "Déplie le détail complet de l'alerte : métadonnées et actions disponibles."
              }
            >
              <Button
                variant="ghost"
                size="icon"
                aria-label={
                  isExpanded
                    ? t("alerts.row.collapseTooltip")
                    : t("alerts.row.expandTooltip")
                }
                onClick={(e) => {
                  e.stopPropagation();
                  onExpand(alert.id);
                }}
              >
                <motion.span
                  animate={{ rotate: isExpanded ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                >
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </motion.span>
              </Button>
            </Tooltip>
          </div>
        </div>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="border-t border-border-dark/50 mt-3 pt-3 animate-slide-down"
            >
              <AlertDetailContent alert={alert} onAction={(action) => {}} />
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

function AlertDetailContent({
  alert,
  onAction,
}: {
  alert: Alert;
  onAction: (action: AlertAction) => void;
}) {
  const metadataEntries = Object.entries(alert.metadata).filter(
    ([key]) => !["_internal"].includes(key),
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {metadataEntries.map(([key, value]) => (
          <div key={key} className="glass rounded-lg p-3">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
              {key.replace(/_/g, " ")}
            </p>
            <p className="text-sm text-white font-mono break-all">
              {String(value)}
            </p>
          </div>
        ))}
      </div>

      {alert.actions.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-border-dark/50">
          {alert.actions.map((action) => (
            <Tooltip
              key={action.action}
              title={action.label}
              description={
                ACTION_DESCRIPTIONS[action.action] ??
                "Exécute cette action sur l'alerte."
              }
            >
              <Button
                variant={
                  action.variant === "danger"
                    ? "danger"
                    : action.variant === "secondary"
                      ? "secondary"
                      : "primary"
                }
                size="sm"
                leftIcon={
                  action.action === "acknowledge" ? (
                    <Check className="w-4 h-4" />
                  ) : action.action === "block_process" ? (
                    <Lock className="w-4 h-4" />
                  ) : action.action === "allow_process" ? (
                    <Unlock className="w-4 h-4" />
                  ) : action.action === "view_network" ? (
                    <Wifi className="w-4 h-4" />
                  ) : action.action === "view_quarantine" ? (
                    <FileText className="w-4 h-4" />
                  ) : (
                    <MoreHorizontal className="w-4 h-4" />
                  )
                }
                onClick={() => onAction(action)}
              >
                {action.label}
              </Button>
            </Tooltip>
          ))}
        </div>
      )}
    </div>
  );
}

interface FilterToolbarProps {
  filters: FilterState;
  onFiltersChange: (filters: Partial<FilterState>) => void;
  stats: {
    total: number;
    filtered: number;
    unacknowledged: number;
    bySeverity: Record<AlertSeverity, number>;
  };
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  soundEnabled: boolean;
  onSoundToggle: () => void;
  desktopNotifications: boolean;
  onDesktopNotificationsToggle: () => void;
  wsConnected: boolean;
}

function FilterToolbar({
  filters,
  onFiltersChange,
  stats,
  viewMode,
  onViewModeChange,
  soundEnabled,
  onSoundToggle,
  desktopNotifications,
  onDesktopNotificationsToggle,
  wsConnected,
}: FilterToolbarProps) {
  const { t } = useTranslation();
  return (
    <Card variant="glass" padding="md">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <Tooltip
              title="Rechercher une alerte"
              description="Filtre les alertes par titre, message, processus ou adresse IP (locale et distante)."
            >
              <Input
                placeholder={t("alerts.filters.searchPlaceholder")}
                value={filters.search}
                onChange={(e) => onFiltersChange({ search: e.target.value })}
                leftIcon={<Search className="w-5 h-5" />}
                className="pl-10"
              />
            </Tooltip>
          </div>
          <div className="flex items-center gap-2">
            <Tooltip
              title="Notifications sonores"
              description="Active ou désactive le son joué à l'arrivée d'une alerte critique."
            >
              <Button
                variant="ghost"
                size="icon"
                onClick={onSoundToggle}
                className={cn(
                  soundEnabled ? "text-shield-amber-400" : "text-gray-500",
                )}
              >
                {soundEnabled ? (
                  <Volume2 className="w-5 h-5" />
                ) : (
                  <VolumeX className="w-5 h-5" />
                )}
              </Button>
            </Tooltip>
            <Tooltip
              title="Notifications bureau"
              description="Active ou désactive les notifications système du navigateur pour les nouvelles alertes."
            >
              <Button
                variant="ghost"
                size="icon"
                onClick={onDesktopNotificationsToggle}
                className={cn(
                  desktopNotifications
                    ? "text-shield-blue-400"
                    : "text-gray-500",
                )}
              >
                <BellIcon className="w-5 h-5" />
              </Button>
            </Tooltip>
            <Tooltip
              title={wsConnected ? t("alerts.filters.websocketConnected") : t("alerts.filters.websocketDisconnected")}
              description={
                wsConnected
                  ? "La connexion temps réel au serveur est active : les alertes arrivent automatiquement."
                  : "Connexion temps réel interrompue : les alertes ne se mettent plus à jour en direct."
              }
            >
              <span
                className={cn(
                  "w-2 h-2 rounded-full",
                  wsConnected
                    ? "bg-shield-green-400 animate-pulse"
                    : "bg-gray-500",
                )}
              />
            </Tooltip>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">
              {t("alerts.filters.severityLabel")}
            </label>
            <div className="flex gap-1">
              {allSeverities
                .filter((s) => s !== "all")
                .map((severity) => (
                  <Tooltip
                    key={severity}
                    title={
                      t(
                        `alerts.filters.severity.${SEVERITY_KEYS[severity as AlertSeverity]}`,
                      ) +
                      " (" +
                      (stats.bySeverity[severity as AlertSeverity] || 0) +
                      ")"
                    }
                    description="Cliquez pour filtrer les alertes de cette sévérité. Cliquez à nouveau pour retirer ce filtre."
                  >
                    <Button
                      variant={
                        filters.severities.includes(severity)
                          ? severity === "critical"
                            ? "danger"
                            : severity === "warning"
                              ? "secondary"
                              : "primary"
                          : "ghost"
                      }
                      size="sm"
                      onClick={() =>
                        onFiltersChange({
                          severities: filters.severities.includes(severity)
                            ? filters.severities.filter((s) => s !== severity)
                            : [...filters.severities, severity],
                        })
                      }
                      className={cn(
                        filters.severities.includes(severity) && "shadow-lg",
                        severity === "critical" &&
                          !filters.severities.includes(severity) &&
                          "hover:bg-shield-red-500/10",
                        severity === "warning" &&
                          !filters.severities.includes(severity) &&
                          "hover:bg-shield-amber-500/10",
                        severity === "info" &&
                          !filters.severities.includes(severity) &&
                          "hover:bg-shield-blue-500/10",
                      )}
                    >
                      <Badge
                        variant={
                          severity === "critical"
                            ? "danger"
                            : severity === "warning"
                              ? "warning"
                              : "info"
                        }
                        size="sm"
                        className="pointer-events-none"
                      >
                        {
                          t(
                            `alerts.filters.severity.${SEVERITY_KEYS[severity as AlertSeverity]}`,
                          )[0]
                        }
                      </Badge>
                    </Button>
                  </Tooltip>
                ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">
              {t("alerts.filters.type")}
            </label>
            <Tooltip
              title="Filtrer par type"
              description="N'affiche que les alertes de la catégorie sélectionnée (connexion, pare-feu, quarantaine, système, réseau, menace)."
            >
              <Select
                placeholder={t("alerts.filters.typeOptions.all")}
                value={
                  filters.types.includes("all")
                    ? "all"
                    : filters.types[0] || "all"
                }
                options={allTypes.map((item) => ({
                  value: item,
                  label:
                    item === "all"
                      ? t("alerts.filters.typeOptions.all")
                      : t(
                          `alerts.filters.typeOptions.${TYPE_KEYS[item as Alert["type"]]}`,
                        ),
                }))}
                onChange={(e) =>
                  onFiltersChange({
                    types:
                      e.target.value === "all"
                        ? ["all"]
                        : [e.target.value as FilterType],
                  })
                }
                className="w-40"
              />
            </Tooltip>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">
              {t("alerts.filters.date")}
            </label>
            <Tooltip
              title="Filtrer par date"
              description="Limite les alertes à la plage de temps choisie (1 h, 6 h, 24 h, 7 j, 30 j ou toutes)."
            >
              <Select
                placeholder={t("alerts.filters.dateOptions.all")}
              value={filters.dateRange.from ? "custom" : "24h"}
              options={[
                { value: "1h", label: t("alerts.filters.dateOptions.hour") },
                { value: "6h", label: t("alerts.filters.dateOptions.6hours") },
                {
                  value: "24h",
                  label: t("alerts.filters.dateOptions.24hours"),
                },
                { value: "7d", label: t("alerts.filters.dateOptions.7days") },
                { value: "30d", label: t("alerts.filters.dateOptions.30days") },
                { value: "all", label: t("alerts.filters.dateOptions.all") },
              ]}
              onChange={(e) => {
                const now = new Date();
                let from: Date | null = null;
                switch (e.target.value) {
                  case "1h":
                    from = new Date(now.getTime() - 3600000);
                    break;
                  case "6h":
                    from = new Date(now.getTime() - 21600000);
                    break;
                  case "24h":
                    from = new Date(now.getTime() - 86400000);
                    break;
                  case "7d":
                    from = new Date(now.getTime() - 604800000);
                    break;
                  case "30d":
                    from = new Date(now.getTime() - 2592000000);
                    break;
                  case "all":
                    from = null;
                    break;
                }
                onFiltersChange({ dateRange: { from, to: now } });
              }}
              className="w-40"
              />
            </Tooltip>
          </div>

          <div className="flex items-center gap-2">
            <Tooltip
              title="Non acquittées uniquement"
              description="N'affiche que les alertes ni acquittées ni ignorées, pour vous concentrer sur ce qui reste à traiter."
            >
              <Switch
                checked={filters.onlyUnacknowledged}
                onChange={(e) =>
                  onFiltersChange({ onlyUnacknowledged: e.target.checked })
                }
                label={t("alerts.filters.unacknowledgedOnly")}
                size="sm"
              />
            </Tooltip>
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">
              {t("alerts.filters.view")}
            </label>
            <div className="flex bg-background-card rounded-lg p-1">
              {(["compact", "list", "comfortable"] as ViewMode[]).map(
                (mode) => (
                  <Tooltip
                    key={mode}
                    title={
                      mode === "compact"
                        ? "Vue compacte"
                        : mode === "list"
                          ? "Vue liste"
                          : "Vue confortable"
                    }
                    description={
                      mode === "compact"
                        ? "Affiche les alertes sur une seule ligne pour gagner de la place."
                        : mode === "list"
                          ? "Vue standard, équilibrée entre densité et lisibilité."
                          : "Affiche plus de détails par alerte pour un confort de lecture maximal."
                    }
                  >
                    <Button
                      variant={viewMode === mode ? "primary" : "ghost"}
                      size="icon"
                      onClick={() => onViewModeChange(mode)}
                      aria-label={t(`alerts.filters.viewModes.${mode}`)}
                    >
                      {mode === "compact" && <Minimize2 className="w-4 h-4" />}
                      {mode === "list" && <Square className="w-4 h-4" />}
                      {mode === "comfortable" && (
                        <Maximize2 className="w-4 h-4" />
                      )}
                    </Button>
                  </Tooltip>
                ),
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm text-gray-400 pt-2 border-t border-border-dark/50">
          <span>
            {t("alerts.filters.shown", {
              filtered: stats.filtered,
              total: stats.total,
            })}
          </span>
          <span>
            {t("alerts.filters.unacknowledged", {
              unacknowledged: stats.unacknowledged,
            })}
          </span>
        </div>
      </div>
    </Card>
  );
}

function StatsDashboard({
  alerts,
  timeRange,
  onTimeRangeChange,
}: {
  alerts: Alert[];
  timeRange: string;
  onTimeRangeChange: (range: string) => void;
}) {
  const { t } = useTranslation();
  const stats = useMemo(() => {
    const bySeverity: Record<AlertSeverity, number> = {
      critical: 0,
      warning: 0,
      info: 0,
    };
    alerts.forEach((a) => {
      bySeverity[a.severity] = (bySeverity[a.severity] || 0) + 1;
    });

    const byType: Record<Alert["type"], number> = {
      connection: 0,
      firewall: 0,
      quarantine: 0,
      system: 0,
      network: 0,
      threat: 0,
    };
    alerts.forEach((a) => {
      byType[a.type] = (byType[a.type] || 0) + 1;
    });

    const topProcesses = alerts
      .filter((a) => a.metadata?.processName)
      .reduce(
        (acc, a) => {
          const name = String(a.metadata.processName);
          acc[name] = (acc[name] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>,
      );

    const sortedProcesses = Object.entries(topProcesses)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([name, count]) => ({ name, count }));

    const now = new Date();
    const hoursAgo =
      timeRange === "1h"
        ? 1
        : timeRange === "6h"
          ? 6
          : timeRange === "24h"
            ? 24
            : 168;
    const intervals =
      timeRange === "1h"
        ? 60
        : timeRange === "6h"
          ? 72
          : timeRange === "24h"
            ? 24
            : 168;
    const intervalMs = (hoursAgo * 3600000) / intervals;

    const timeline = Array.from({ length: intervals }, (_, i) => {
      const time = new Date(now.getTime() - (intervals - i) * intervalMs);
      const critical = alerts.filter(
        (a) =>
          a.severity === "critical" &&
          new Date(a.timestamp).getTime() >= time.getTime() - intervalMs &&
          new Date(a.timestamp).getTime() < time.getTime(),
      ).length;
      const warning = alerts.filter(
        (a) =>
          a.severity === "warning" &&
          new Date(a.timestamp).getTime() >= time.getTime() - intervalMs &&
          new Date(a.timestamp).getTime() < time.getTime(),
      ).length;
      const info = alerts.filter(
        (a) =>
          a.severity === "info" &&
          new Date(a.timestamp).getTime() >= time.getTime() - intervalMs &&
          new Date(a.timestamp).getTime() < time.getTime(),
      ).length;
      return { time: time.toISOString(), critical, warning, info };
    });

    return { bySeverity, byType, topProcesses: sortedProcesses, timeline };
  }, [alerts, timeRange]);

  const severityCards = [
    {
      key: "total",
      label: t("alerts.stats.cards.total"),
      value: alerts.length,
      color: "#64748b",
      icon: <Bell className="w-5 h-5" />,
    },
    {
      key: "critical",
      label: t("alerts.stats.cards.critical"),
      value: stats.bySeverity.critical || 0,
      color: "#ef4444",
      icon: <AlertTriangle className="w-5 h-5" />,
    },
    {
      key: "warning",
      label: t("alerts.stats.cards.high"),
      value: stats.bySeverity.warning || 0,
      color: "#f59e0b",
      icon: <AlertTriangle className="w-5 h-5" />,
    },
    {
      key: "info",
      label: t("alerts.stats.cards.info"),
      value: stats.bySeverity.info || 0,
      color: "#3b82f6",
      icon: <Info className="w-5 h-5" />,
    },
  ];

  const pieData = Object.entries(stats.byType)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({
      name: t(`alerts.filters.typeOptions.${TYPE_KEYS[name as Alert["type"]]}`),
      value,
      color:
        name === "threat"
          ? "#ef4444"
          : name === "firewall"
            ? "#f59e0b"
            : name === "quarantine"
              ? "#8b5cf6"
              : name === "network"
                ? "#06b6d4"
                : name === "connection"
                  ? "#3b82f6"
                  : "#22c55e",
    }));

  const pieChartData =
    pieData.length > 0
      ? pieData
      : [{ name: t("alerts.stats.charts.noData", "Aucune donnée"), value: 1, color: "#334155" }];

  const barData =
    stats.topProcesses.length > 0
      ? stats.topProcesses
      : [{ name: t("alerts.stats.charts.noData", "Aucune donnée"), count: 0 }];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-white">
            {t("alerts.stats.title")}
          </h3>
          <p className="text-gray-400">{t("alerts.stats.subtitle")}</p>
        </div>
        <Tooltip
          title="Plage de temps des statistiques"
          description="Choisit la période analysée par les graphiques (1 h, 6 h, 24 h ou 7 jours)."
        >
          <Select
            value={timeRange}
            options={[
              { value: "1h", label: t("alerts.stats.range.hour") },
              { value: "6h", label: t("alerts.stats.range.6hours") },
              { value: "24h", label: t("alerts.stats.range.24hours") },
              { value: "7d", label: t("alerts.stats.range.7days") },
            ]}
            onChange={(e) => onTimeRangeChange(e.target.value)}
            className="w-48"
          />
        </Tooltip>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {severityCards.map((card) => (
          <Card key={card.key} variant="glass-strong" padding="md" hover>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-400">{card.label}</p>
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20 }}
                  className="text-3xl font-bold text-white mt-1"
                >
                  {formatNumber(card.value)}
                </motion.div>
              </div>
              <div
                className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center",
                  `bg-[${card.color}]/20 text-[${card.color}]`,
                )}
              >
                {card.icon}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartContainer
          title={t("alerts.stats.charts.overTime")}
          subtitle={t("alerts.stats.charts.volumeBySeverity")}
          height={350}
        >
          <AreaChartComponent
            data={stats.timeline}
            xKey="time"
            areas={[
              {
                key: "critical",
                label: t("alerts.stats.cards.critical"),
                color: "#ef4444",
                opacity: 0.4,
              },
              {
                key: "warning",
                label: t("alerts.stats.cards.high"),
                color: "#f59e0b",
                opacity: 0.4,
              },
              {
                key: "info",
                label: t("alerts.stats.cards.info"),
                color: "#3b82f6",
                opacity: 0.4,
              },
            ]}
            stacked
            animated
          />
        </ChartContainer>

        <ChartContainer
          title={t("alerts.stats.charts.typesDistribution")}
          subtitle={t("alerts.stats.charts.breakdownByCategory")}
          height={350}
        >
          <PieChartComponent
            data={pieChartData}
            innerRadius={50}
            outerRadius={100}
            animated
            showLabels={pieData.length > 0}
          />
        </ChartContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartContainer
          title={t("alerts.stats.charts.topProcesses")}
          subtitle={t("alerts.stats.charts.processesMostAlerts")}
          height={300}
        >
          <BarChartComponent
            data={barData}
            xKey="name"
            bars={[
              {
                key: "count",
                label: t("alerts.stats.charts.alertCount"),
                color: "#3b82f6",
              },
            ]}
            horizontal
            height={300}
            animated
          />
        </ChartContainer>

        <ChartContainer
          title={t("alerts.stats.charts.severityTrend")}
          subtitle={t("alerts.stats.charts.severityOverTime")}
          height={300}
        >
          <LineChartComponent
            data={stats.timeline}
            xKey="time"
            lines={[
              {
                key: "critical",
                label: t("alerts.stats.cards.critical"),
                color: "#ef4444",
                strokeWidth: 2,
              },
              {
                key: "warning",
                label: t("alerts.stats.cards.high"),
                color: "#f59e0b",
                strokeWidth: 2,
              },
              {
                key: "info",
                label: t("alerts.stats.cards.info"),
                color: "#3b82f6",
                strokeWidth: 2,
              },
            ]}
            showDots={false}
            animated
          />
        </ChartContainer>
      </div>
    </div>
  );
}

function AlertDetailModal({
  alert,
  isOpen,
  onClose,
  onAcknowledge,
  onDismiss,
  onAction,
}: AlertDetailModalProps) {
  if (!alert) return null;

  const { t } = useTranslation();
  const metadataEntries = Object.entries(alert.metadata).filter(
    ([key]) => !["_internal"].includes(key),
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={alert.title}
      description={
        t(`alerts.filters.severity.${SEVERITY_KEYS[alert.severity]}`) +
        " • " +
        t(`alerts.filters.typeOptions.${TYPE_KEYS[alert.type]}`) +
        " • " +
        formatRelativeTime(alert.timestamp)
      }
      size="lg"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <SeverityBadge severity={alert.severity} size="md" />
          <TypeBadge type={alert.type} />
          <Badge
            variant={
              alert.acknowledged
                ? "success"
                : alert.dismissed
                  ? "neutral"
                  : "warning"
            }
            size="sm"
            dot
          >
            {alert.acknowledged
              ? t("alerts.row.acknowledged")
              : alert.dismissed
                ? t("common.dismiss")
                : t("alerts.detailModal.unacknowledged")}
          </Badge>
          <Badge
            variant="neutral"
            size="sm"
            icon={<Clock className="w-3 h-3" />}
          >
            {formatDate(alert.timestamp, "PPpp")}
          </Badge>
        </div>

        <div className="glass rounded-xl p-4">
          <h4 className="text-sm font-medium text-gray-400 mb-3">
            {t("alerts.detailModal.message")}
          </h4>
          <p className="text-white whitespace-pre-wrap">{alert.message}</p>
        </div>

        {metadataEntries.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-gray-400 mb-3">
              {t("alerts.detailModal.metadata")}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {metadataEntries.map(([key, value]) => (
                <div key={key} className="glass rounded-lg p-3">
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
                    {key.replace(/_/g, " ")}
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="text-sm text-white font-mono break-all flex-1">
                      {String(value)}
                    </code>
                    <Tooltip
                      title="Copier la valeur"
                      description="Copie cette métadonnée dans le presse-papiers."
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          navigator.clipboard.writeText(String(value))
                        }
                      >
                        <Copy className="w-4 h-4 text-gray-500 hover:text-white" />
                      </Button>
                    </Tooltip>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {alert.actions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-4 border-t border-border-dark/50">
            {alert.actions.map((action) => (
              <Tooltip
                key={action.action}
                title={action.label}
                description={
                  ACTION_DESCRIPTIONS[action.action] ??
                  "Exécute cette action sur l'alerte."
                }
              >
                <Button
                  variant={
                    action.variant === "danger"
                      ? "danger"
                      : action.variant === "secondary"
                        ? "secondary"
                        : "primary"
                  }
                  leftIcon={
                    action.action === "acknowledge" ? (
                      <Check className="w-4 h-4" />
                    ) : action.action === "block_process" ? (
                      <Lock className="w-4 h-4" />
                    ) : action.action === "allow_process" ? (
                      <Unlock className="w-4 h-4" />
                    ) : action.action === "view_network" ? (
                      <Wifi className="w-4 h-4" />
                    ) : action.action === "view_quarantine" ? (
                      <FileText className="w-4 h-4" />
                    ) : (
                      <MoreHorizontal className="w-4 h-4" />
                    )
                  }
                  onClick={() => {
                    onAction(action, alert);
                    onClose();
                  }}
                >
                  {action.label}
                </Button>
              </Tooltip>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-4 border-t border-border-dark/50">
          <Tooltip
            title="Fermer"
            description="Ferme la fenêtre de détail de l'alerte."
          >
            <Button variant="secondary" onClick={onClose}>
              {t("alerts.detailModal.close")}
            </Button>
          </Tooltip>
          {!alert.acknowledged && (
            <Tooltip
              title="Acquitter l'alerte"
              description="Marque cette alerte comme acquittée puis ferme la fenêtre."
            >
              <Button
                leftIcon={<Check className="w-4 h-4" />}
                onClick={() => {
                  onAcknowledge(alert.id);
                  onClose();
                }}
              >
                {t("alerts.detailModal.acknowledge")}
              </Button>
            </Tooltip>
          )}
        </div>
      </div>
    </Modal>
  );
}

function BulkActionsModal({
  isOpen,
  onClose,
  visibleAlerts,
  onAcknowledgeAll,
  onAcknowledgeBySeverity,
  onExport,
}: BulkActionsModalProps) {
  const { t } = useTranslation();
  const unackCount = visibleAlerts.filter(
    (a) => !a.acknowledged && !a.dismissed,
  ).length;
  const criticalCount = visibleAlerts.filter(
    (a) => a.severity === "critical" && !a.acknowledged,
  ).length;
  const warningCount = visibleAlerts.filter(
    (a) => a.severity === "warning" && !a.acknowledged,
  ).length;
  const infoCount = visibleAlerts.filter(
    (a) => a.severity === "info" && !a.acknowledged,
  ).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("alerts.bulkModal.title")}
      description={t("alerts.bulkModal.subtitle", {
        count: visibleAlerts.length,
        unacknowledged: unackCount,
      })}
      size="md"
    >
      <div className="space-y-6">
        <Card variant="outlined" padding="md">
          <h4 className="text-sm font-medium text-gray-400 mb-3">
            {t("alerts.bulkModal.acknowledgeBySeverity")}
          </h4>
          <div className="flex flex-wrap gap-2">
            {criticalCount > 0 && (
              <Tooltip
                title="Acquitter les critiques"
                description="Acquitte en une fois toutes les alertes critiques non acquittées visibles."
              >
                <Button
                  variant="danger"
                  leftIcon={<CheckCheck className="w-4 h-4" />}
                  onClick={() => {
                    onAcknowledgeBySeverity("critical");
                    onClose();
                  }}
                >
                  {t("alerts.bulkModal.severity.critical", {
                    count: criticalCount,
                  })}
                </Button>
              </Tooltip>
            )}
            {warningCount > 0 && (
              <Tooltip
                title="Acquitter les élevées"
                description="Acquitte en une fois toutes les alertes de sévérité élevée non acquittées visibles."
              >
                <Button
                  variant="secondary"
                  leftIcon={<CheckCheck className="w-4 h-4" />}
                  onClick={() => {
                    onAcknowledgeBySeverity("warning");
                    onClose();
                  }}
                >
                  {t("alerts.bulkModal.severity.high", { count: warningCount })}
                </Button>
              </Tooltip>
            )}
            {infoCount > 0 && (
              <Tooltip
                title="Acquitter les informatives"
                description="Acquitte en une fois toutes les alertes informatives non acquittées visibles."
              >
                <Button
                  variant="primary"
                  leftIcon={<CheckCheck className="w-4 h-4" />}
                  onClick={() => {
                    onAcknowledgeBySeverity("info");
                    onClose();
                  }}
                >
                  {t("alerts.bulkModal.severity.info", { count: infoCount })}
                </Button>
              </Tooltip>
            )}
          </div>
        </Card>

        <Card variant="outlined" padding="md">
          <h4 className="text-sm font-medium text-gray-400 mb-3">
            {t("alerts.bulkModal.acknowledgeAllVisible")}
          </h4>
          <p className="text-gray-400 text-sm mb-3">
            {t("alerts.bulkModal.acknowledgeAllDesc", { count: unackCount })}
          </p>
          <Tooltip
            title="Tout acquitter"
            description="Acquitte toutes les alertes visibles non acquittées et non ignorées en une seule action."
          >
            <Button
              variant="primary"
              leftIcon={<CheckCheck className="w-4 h-4" />}
              onClick={() => {
                onAcknowledgeAll();
                onClose();
              }}
              disabled={unackCount === 0}
            >
              {t("alerts.bulkModal.acknowledgeAll", { count: unackCount })}
            </Button>
          </Tooltip>
        </Card>

        <Card variant="outlined" padding="md">
          <h4 className="text-sm font-medium text-gray-400 mb-3">
            {t("alerts.bulkModal.exportFiltered")}
          </h4>
          <p className="text-gray-400 text-sm mb-3">
            {t("alerts.bulkModal.exportFilteredDesc", {
              count: visibleAlerts.length,
            })}
          </p>
          <div className="flex gap-2">
            <Tooltip
              title="Exporter en JSON"
              description="Télécharge les alertes filtrées dans un fichier JSON structuré."
            >
              <Button
                variant="secondary"
                leftIcon={<FileText className="w-4 h-4" />}
                onClick={() => {
                  onExport("json");
                  onClose();
                }}
                disabled={visibleAlerts.length === 0}
              >
                {t("alerts.bulkModal.exportJson")}
              </Button>
            </Tooltip>
            <Tooltip
              title="Exporter en CSV"
              description="Télécharge les alertes filtrées dans un fichier CSV compatible tableur."
            >
              <Button
                variant="secondary"
                leftIcon={<Download className="w-4 h-4" />}
                onClick={() => {
                  onExport("csv");
                  onClose();
                }}
                disabled={visibleAlerts.length === 0}
              >
                {t("alerts.bulkModal.exportCsv")}
              </Button>
            </Tooltip>
          </div>
        </Card>
      </div>
    </Modal>
  );
}

function AlertRulesModal({ isOpen, onClose }: AlertRulesModalProps) {
  const { t } = useTranslation();
  const [rules, setRules] = useState<
    Array<{
      id: string;
      name: string;
      enabled: boolean;
      type: Alert["type"];
      condition: string;
      threshold: number;
      severity: AlertSeverity;
      actions: string[];
    }>
  >([
    {
      id: "1",
      name: t("alerts.rulesModal.builtIn.highConnectionRate"),
      enabled: true,
      type: "network",
      condition: "connections_per_second >",
      threshold: 100,
      severity: "warning",
      actions: ["alert"],
    },
    {
      id: "2",
      name: t("alerts.rulesModal.builtIn.suspiciousPortAccess"),
      enabled: true,
      type: "connection",
      condition: "port in",
      threshold: 0,
      severity: "critical",
      actions: ["alert", "block"],
    },
    {
      id: "3",
      name: t("alerts.rulesModal.builtIn.quarantineDetection"),
      enabled: true,
      type: "quarantine",
      condition: "threat_detected",
      threshold: 0,
      severity: "critical",
      actions: ["alert", "quarantine"],
    },
    {
      id: "4",
      name: t("alerts.rulesModal.builtIn.firewallRuleHit"),
      enabled: false,
      type: "firewall",
      condition: "blocked_connections >",
      threshold: 50,
      severity: "warning",
      actions: ["alert"],
    },
    {
      id: "5",
      name: t("alerts.rulesModal.builtIn.systemResourceExhaustion"),
      enabled: true,
      type: "system",
      condition: "cpu_usage >",
      threshold: 90,
      severity: "warning",
      actions: ["alert"],
    },
  ]);
  const [showCreate, setShowCreate] = useState(false);
  const [newRule, setNewRule] = useState({
    name: "",
    type: "network" as Alert["type"],
    condition: "connections_per_second >",
    threshold: 100,
    severity: "warning" as AlertSeverity,
    actions: ["alert"] as string[],
  });

  const handleCreate = () => {
    if (!newRule.name.trim()) return;
    setRules([
      ...rules,
      { ...newRule, id: Date.now().toString(), enabled: true },
    ]);
    setNewRule({
      name: "",
      type: "network",
      condition: "connections_per_second >",
      threshold: 100,
      severity: "warning",
      actions: ["alert"],
    });
    setShowCreate(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("alerts.rulesModal.title")}
      description={t("alerts.rulesModal.subtitle")}
      size="xl"
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h4 className="text-lg font-semibold text-white">
            {t("alerts.rulesModal.customRules")}
          </h4>
          <Tooltip
            title="Créer une règle"
            description="Ajoute une nouvelle règle d'alerte personnalisée (type, condition, seuil, sévérité et actions)."
          >
            <Button
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setShowCreate(true)}
            >
              {t("alerts.rulesModal.createRule")}
            </Button>
          </Tooltip>
        </div>

        {showCreate ? (
          <Card variant="glass" padding="md" className="animate-slide-up">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label={t("alerts.rulesModal.form.ruleName")}
                  placeholder={t("alerts.rulesModal.form.ruleNamePlaceholder")}
                  value={newRule.name}
                  onChange={(e) =>
                    setNewRule({ ...newRule, name: e.target.value })
                  }
                />
                <Select
                  label={t("alerts.rulesModal.form.alertType")}
                  value={newRule.type}
                  options={allTypes
                    .filter((item) => item !== "all")
                    .map((item) => ({
                      value: item,
                      label: t(`alerts.filters.typeOptions.${TYPE_KEYS[item]}`),
                    }))}
                  onChange={(e) =>
                    setNewRule({
                      ...newRule,
                      type: e.target.value as Alert["type"],
                    })
                  }
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Select
                  label={t("alerts.rulesModal.form.condition")}
                  value={newRule.condition}
                  options={[
                    {
                      value: "connections_per_second >",
                      label: t(
                        "alerts.rulesModal.form.conditionOptions.connectionsPerSec",
                      ),
                    },
                    {
                      value: "bandwidth_mbps >",
                      label: t(
                        "alerts.rulesModal.form.conditionOptions.bandwidthMbps",
                      ),
                    },
                    {
                      value: "port in",
                      label: t(
                        "alerts.rulesModal.form.conditionOptions.portInList",
                      ),
                    },
                    {
                      value: "threat_detected",
                      label: t(
                        "alerts.rulesModal.form.conditionOptions.threatDetected",
                      ),
                    },
                    {
                      value: "blocked_connections >",
                      label: t(
                        "alerts.rulesModal.form.conditionOptions.blockedConnections",
                      ),
                    },
                    {
                      value: "cpu_usage >",
                      label: t(
                        "alerts.rulesModal.form.conditionOptions.cpuUsage",
                      ),
                    },
                    {
                      value: "memory_usage >",
                      label: t(
                        "alerts.rulesModal.form.conditionOptions.memoryUsage",
                      ),
                    },
                  ]}
                  onChange={(e) =>
                    setNewRule({ ...newRule, condition: e.target.value })
                  }
                />
                <Input
                  label={t("alerts.rulesModal.form.threshold")}
                  type="number"
                  value={newRule.threshold}
                  onChange={(e) =>
                    setNewRule({
                      ...newRule,
                      threshold: Number(e.target.value),
                    })
                  }
                />
                <Select
                  label={t("alerts.rulesModal.form.severity")}
                  value={newRule.severity}
                  options={["critical", "warning", "info"].map((s) => ({
                    value: s,
                    label: t(
                      `alerts.filters.severity.${SEVERITY_KEYS[s as AlertSeverity]}`,
                    ),
                  }))}
                  onChange={(e) =>
                    setNewRule({
                      ...newRule,
                      severity: e.target.value as AlertSeverity,
                    })
                  }
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="text-sm text-gray-400">
                  {t("alerts.rulesModal.form.actions")}
                </label>
                <div className="flex gap-2">
                  {["alert", "block", "quarantine", "notify"].map((action) => (
                    <label
                      key={action}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-border-light bg-background-card text-shield-blue-500"
                        checked={newRule.actions.includes(action)}
                        onChange={(e) =>
                          setNewRule({
                            ...newRule,
                            actions: e.target.checked
                              ? [...newRule.actions, action]
                              : newRule.actions.filter((a) => a !== action),
                          })
                        }
                      />
                      <span className="text-sm text-gray-300 capitalize">
                        {t(`alerts.rulesModal.form.actionOptions.${action}`)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-border-dark/50">
                <Tooltip
                  title="Annuler"
                  description="Ferme le formulaire sans créer la règle."
                >
                  <Button
                    variant="secondary"
                    onClick={() => setShowCreate(false)}
                  >
                    {t("alerts.rulesModal.form.cancel")}
                  </Button>
                </Tooltip>
                <Tooltip
                  title="Créer la règle"
                  description="Valide et ajoute la nouvelle règle à la liste."
                >
                  <Button onClick={handleCreate}>
                    {t("alerts.rulesModal.form.create")}
                  </Button>
                </Tooltip>
              </div>
            </div>
          </Card>
        ) : null}

        <div className="space-y-3">
          {rules.map((rule) => (
            <Card key={rule.id} variant="glass" padding="md">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <Tooltip
                      title={rule.enabled ? "Désactiver la règle" : "Activer la règle"}
                      description="Active ou désactive l'évaluation de cette règle d'alerte."
                    >
                      <Switch
                        checked={rule.enabled}
                        onChange={(e) =>
                          setRules(
                            rules.map((r) =>
                              r.id === rule.id
                                ? { ...r, enabled: e.target.checked }
                                : r,
                            ),
                          )
                        }
                        size="sm"
                      />
                    </Tooltip>
                    <div>
                      <h5 className="font-medium text-white">{rule.name}</h5>
                      <p className="text-sm text-gray-400">
                        {t(
                          `alerts.filters.typeOptions.${TYPE_KEYS[rule.type]}`,
                        ) +
                          " • " +
                          rule.condition +
                          " " +
                          rule.threshold +
                          " • " +
                          t(
                            `alerts.filters.severity.${SEVERITY_KEYS[rule.severity]}`,
                          )}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {rule.actions.map((action) => (
                        <Badge key={action} variant="neutral" size="sm">
                          {t(`alerts.rulesModal.form.actionOptions.${action}`)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <Tooltip
                  title="Supprimer la règle"
                  description="Supprime définitivement cette règle d'alerte personnalisée."
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setRules(rules.filter((r) => r.id !== rule.id))
                    }
                    aria-label={t("alerts.rulesModal.deleteRule")}
                  >
                    <X className="w-4 h-4 text-gray-500 hover:text-shield-red-400" />
                  </Button>
                </Tooltip>
              </div>
            </Card>
          ))}
        </div>

        <div className="pt-4 border-t border-border-dark/50">
          <h4 className="text-lg font-semibold text-white mb-4">
            {t("alerts.rulesModal.notificationPreferences")}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {allTypes
              .filter((t) => t !== "all")
              .map((type) => (
                <Card key={type} variant="outlined" padding="md">
                  <div className="flex items-center gap-3 mb-3">
                    <Badge variant="neutral" icon={TYPE_ICONS[type]}>
                      {t(`alerts.filters.typeOptions.${TYPE_KEYS[type]}`)}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {["critical", "warning", "info"].map((severity) => (
                      <label
                        key={severity}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-border-light bg-background-card text-shield-blue-500"
                          defaultChecked={severity !== "info"}
                        />
                        <SeverityBadge
                          severity={severity as AlertSeverity}
                          size="sm"
                        />
                      </label>
                    ))}
                  </div>
                </Card>
              ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

function KeyboardShortcutsHelp() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const shortcuts = [
    { keys: ["J"], description: t("alerts.shortcutsModal.nextAlert") },
    { keys: ["K"], description: t("alerts.shortcutsModal.previousAlert") },
    {
      keys: ["A"],
      description: t("alerts.shortcutsModal.acknowledgeSelected"),
    },
    { keys: ["D"], description: t("alerts.shortcutsModal.dismissSelected") },
    { keys: ["E"], description: t("alerts.shortcutsModal.expandCollapse") },
    { keys: ["/"], description: t("alerts.shortcutsModal.focusSearch") },
    { keys: ["Escape"], description: t("alerts.shortcutsModal.closeModal") },
    {
      keys: ["Shift", "A"],
      description: t("alerts.shortcutsModal.acknowledgeAllVisible"),
    },
    {
      keys: ["Shift", "E"],
      description: t("alerts.shortcutsModal.exportFiltered"),
    },
    {
      keys: ["Ctrl", "K"],
      description: t("alerts.shortcutsModal.commandPalette"),
    },
  ];

  return (
    <>
      <Tooltip
        title="Raccourcis clavier"
        description="Affiche la liste des raccourcis clavier pour naviguer et agir rapidement sur les alertes."
      >
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(true)}
          aria-label={t("alerts.shortcutsModal.title")}
        >
          <KeyIcon className="w-5 h-5 text-gray-400 hover:text-white" />
        </Button>
      </Tooltip>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t("alerts.shortcutsModal.title")}
        size="md"
      >
        <div className="space-y-3">
          {shortcuts.map((shortcut, index) => (
            <div
              key={index}
              className="flex items-center justify-between py-2 border-b border-border-dark/50 last:border-0"
            >
              <span className="text-gray-300">{shortcut.description}</span>
              <div className="flex items-center gap-1">
                {shortcut.keys.map((key, i) => (
                  <span key={i} className="flex items-center gap-1">
                    <kbd className="px-2 py-1 text-xs bg-background-card border border-border-light rounded font-mono text-white">
                      {key}
                    </kbd>
                    {i < shortcut.keys.length - 1 && (
                      <span className="text-gray-500 text-xs">+</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </>
  );
}

export default function Alerts() {
  const { t } = useTranslation();
  const {
    alerts: contextAlerts,
    acknowledgeAlert: ctxAcknowledge,
    dismissAlert: ctxDismiss,
    clearAlerts: ctxClear,
  } = useAlertsContext();
  const {
    stats: hookStats,
    soundEnabled,
    setSoundEnabled,
    desktopNotifications,
    setDesktopNotifications,
  } = useAlerts();
  const { isConnected: wsConnected } = useWebSocket();
  const { state: appState, fetchData } = useApp();
  const { success: toastSuccess, error: toastError } = useToast();

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    severities: ["all"],
    types: ["all"],
    dateRange: { from: null, to: null },
    onlyUnacknowledged: false,
  });
  const [sort, setSort] = useState<SortState>({
    field: "timestamp",
    direction: "desc",
  });
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [activeTab, setActiveTab] = useState<ActiveTab>("feed");
  const [selectedAlerts, setSelectedAlerts] = useState<Set<string>>(new Set());
  const [expandedAlert, setExpandedAlert] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [detailAlert, setDetailAlert] = useState<Alert | null>(null);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [statsTimeRange, setStatsTimeRange] = useState("24h");
  const [lastAlertId, setLastAlertId] = useState<string | null>(null);
  const alertListRef = useRef<HTMLDivElement>(null);

  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    if (contextAlerts.length > 0 || !appState.isLoading) {
      setHasLoaded(true);
    }
  }, [contextAlerts.length, appState.isLoading]);

  const alerts = useMemo(() => {
    let result = [...contextAlerts].sort((a, b) => {
      const aVal = a[sort.field];
      const bVal = b[sort.field];
      if (aVal < bVal) return sort.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sort.direction === "asc" ? 1 : -1;
      return 0;
    });

    if (filters.search) {
      const search = filters.search.toLowerCase();
      result = result.filter(
        (a) =>
          a.message.toLowerCase().includes(search) ||
          a.title.toLowerCase().includes(search) ||
          String(a.metadata.processName || "")
            .toLowerCase()
            .includes(search) ||
          String(a.metadata.remoteAddress || "")
            .toLowerCase()
            .includes(search) ||
          String(a.metadata.localAddress || "")
            .toLowerCase()
            .includes(search),
      );
    }

    if (filters.severities.length > 0 && !filters.severities.includes("all")) {
      result = result.filter((a) => filters.severities.includes(a.severity));
    }

    if (filters.types.length > 0 && !filters.types.includes("all")) {
      result = result.filter((a) => filters.types.includes(a.type));
    }

    if (filters.dateRange.from) {
      const fromTime = filters.dateRange.from.getTime();
      const toTime = filters.dateRange.to?.getTime() || Date.now();
      result = result.filter((a) => {
        const t = new Date(a.timestamp).getTime();
        return t >= fromTime && t <= toTime;
      });
    }

    if (filters.onlyUnacknowledged) {
      result = result.filter((a) => !a.acknowledged && !a.dismissed);
    }

    return result;
  }, [contextAlerts, filters, sort]);

  const filteredStats = useMemo(
    () => ({
      total: contextAlerts.length,
      filtered: alerts.length,
      unacknowledged: alerts.filter((a) => !a.acknowledged && !a.dismissed)
        .length,
      bySeverity: alerts.reduce(
        (acc, a) => {
          acc[a.severity] = (acc[a.severity] || 0) + 1;
          return acc;
        },
        { critical: 0, warning: 0, info: 0 } as Record<AlertSeverity, number>,
      ),
    }),
    [contextAlerts, alerts],
  );

  const acknowledgeAlert = useCallback(
    (id: string) => {
      const alert = contextAlerts.find((a) => a.id === id);
      ctxAcknowledge(id);
      setSelectedAlerts((prev) => {
        const n = new Set(prev);
        n.delete(id);
        return n;
      });
      if (alert) toastSuccess(`Alerte acquittée : ${alert.title}`);
    },
    [ctxAcknowledge, contextAlerts],
  );

  const dismissAlert = useCallback(
    (id: string) => {
      const alert = contextAlerts.find((a) => a.id === id);
      ctxDismiss(id);
      setSelectedAlerts((prev) => {
        const n = new Set(prev);
        n.delete(id);
        return n;
      });
      if (alert) toastSuccess(`Alerte ignorée : ${alert.title}`);
    },
    [ctxDismiss, contextAlerts],
  );

  const handleViewDetail = useCallback(
    (id: string) => {
      const alert = contextAlerts.find((a) => a.id === id);
      if (alert) setDetailAlert(alert);
    },
    [contextAlerts],
  );

  const handleAcknowledgeAll = useCallback(() => {
    const toAck = alerts.filter((a) => !a.acknowledged && !a.dismissed);
    toAck.forEach((a) => ctxAcknowledge(a.id));
    setSelectedAlerts(new Set());
    if (toAck.length > 0) toastSuccess(`${toAck.length} alerte(s) acquittée(s)`);
  }, [alerts, ctxAcknowledge, toastSuccess]);

  const handleAcknowledgeBySeverity = useCallback(
    (severity: AlertSeverity) => {
      const toAck = alerts.filter(
        (a) => a.severity === severity && !a.acknowledged && !a.dismissed,
      );
      toAck.forEach((a) => ctxAcknowledge(a.id));
      setSelectedAlerts(new Set());
      if (toAck.length > 0) toastSuccess(`${toAck.length} alerte(s) de sévérité ${severity} acquittée(s)`);
    },
    [alerts, ctxAcknowledge, toastSuccess],
  );

  const handleExport = useCallback(
    (format: "csv" | "json") => {
      const data = alerts.map((a) => ({
        id: a.id,
        timestamp: a.timestamp,
        severity: a.severity,
        type: a.type,
        title: a.title,
        message: a.message,
        source: a.source,
        acknowledged: a.acknowledged,
        dismissed: a.dismissed,
        ...a.metadata,
      }));

      if (format === "json") {
        const blob = new Blob([JSON.stringify(data, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `alerts-${new Date().toISOString().split("T")[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const headers = [
          "id",
          "timestamp",
          "severity",
          "type",
          "title",
          "message",
          "source",
          "acknowledged",
          "dismissed",
          ...new Set(data.flatMap((d) => Object.keys(d))),
        ];
        const rows = data.map((d) =>
          headers.map(
            (h) =>
              `"${String(d[h as keyof typeof d] || "").replace(/"/g, '""')}"`,
          ),
        );
        const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join(
          "\n",
        );
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `alerts-${new Date().toISOString().split("T")[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      }
      toastSuccess(`${alerts.length} alerte(s) exportée(s) en ${format.toUpperCase()}`);
    },
    [alerts, toastSuccess],
  );

  const handleAlertAction = useCallback(
    (action: AlertAction, alert: Alert) => {
      switch (action.action) {
        case "acknowledge":
          ctxAcknowledge(alert.id);
          break;
        case "block_process":
          if (alert.metadata.processPath) {
            api
              .post("/api/firewall/rules", {
                name: `Block ${alert.metadata.processName}`,
                action: "block",
                direction: "outbound",
                program_path: alert.metadata.processPath,
                enabled: true,
              })
              .catch(console.error);
          }
          break;
        case "allow_process":
          if (alert.metadata.processPath) {
            api
              .post("/api/firewall/rules", {
                name: `Allow ${alert.metadata.processName}`,
                action: "allow",
                direction: "outbound",
                program_path: alert.metadata.processPath,
                enabled: true,
              })
              .catch(console.error);
          }
          break;
        case "view_network":
          break;
        case "view_quarantine":
          break;
      }
    },
    [ctxAcknowledge],
  );

  useEffect(() => {
    const newAlerts = contextAlerts.filter(
      (a) => !a.dismissed && a.id !== lastAlertId,
    );
    if (newAlerts.length > 0 && lastAlertId !== null) {
      const latest = newAlerts[0];
      if (latest.severity === "critical" && soundEnabled) {
        const audio = new Audio("/alert-sound.mp3");
        audio.volume = 0.3;
        audio.play().catch(() => {});
      }
      if (
        desktopNotifications &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        new Notification(latest.title, {
          body: latest.message,
          icon: "/shield-icon.svg",
          tag: latest.id,
          requireInteraction: latest.severity === "critical",
        });
      }
      setLastAlertId(latest.id);
    } else if (lastAlertId === null && contextAlerts.length > 0) {
      setLastAlertId(contextAlerts[0].id);
    }
  }, [contextAlerts, lastAlertId, soundEnabled, desktopNotifications]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        if (e.key !== "Escape") return;
      }

      const visibleAlerts = alerts.filter((a) => !a.dismissed);

      switch (e.key) {
        case "j":
          e.preventDefault();
          setFocusedIndex((prev) =>
            Math.min(prev + 1, visibleAlerts.length - 1),
          );
          break;
        case "k":
          e.preventDefault();
          setFocusedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case "a":
          if (e.shiftKey) {
            e.preventDefault();
            handleAcknowledgeAll();
          } else if (visibleAlerts[focusedIndex]) {
            e.preventDefault();
            acknowledgeAlert(visibleAlerts[focusedIndex].id);
          }
          break;
        case "d":
          if (visibleAlerts[focusedIndex]) {
            e.preventDefault();
            dismissAlert(visibleAlerts[focusedIndex].id);
          }
          break;
        case "e":
          if (visibleAlerts[focusedIndex]) {
            e.preventDefault();
            setExpandedAlert((prev) =>
              prev === visibleAlerts[focusedIndex].id
                ? null
                : visibleAlerts[focusedIndex].id,
            );
          }
          break;
        case "/":
          e.preventDefault();
          (
            document.querySelector(
              'input[placeholder*="Search"]',
            ) as HTMLInputElement
          )?.focus();
          break;
        case "Escape":
          setDetailAlert(null);
          setShowBulkActions(false);
          setShowRules(false);
          setSelectedAlerts(new Set());
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    alerts,
    focusedIndex,
    acknowledgeAlert,
    dismissAlert,
    handleAcknowledgeAll,
  ]);

  useEffect(() => {
    const focusedAlert = alerts.filter((a) => !a.dismissed)[focusedIndex];
    if (focusedAlert && alertListRef.current) {
      const element = alertListRef.current.querySelector(
        `[data-alert-id="${focusedAlert.id}"]`,
      );
      element?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [focusedIndex, alerts]);

  const tabs = [
    {
      label: t("alerts.page.tabs.feed"),
      value: "feed" as ActiveTab,
      icon: <Bell className="w-4 h-4" />,
    },
    {
      label: t("alerts.page.tabs.stats"),
      value: "stats" as ActiveTab,
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      label: t("alerts.page.tabs.rules"),
      value: "rules" as ActiveTab,
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  if (appState.isLoading && contextAlerts.length === 0 && !hasLoaded) {
    return <PageLoader variant="list" title={t("alerts.page.title")} subtitle={t("alerts.page.subtitle")} />;
  }

  return (
    <div className="space-y-6" role="main" aria-label={t("alerts.page.title")}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Bell className="w-6 h-6 text-shield-amber-400" />
            {t("alerts.page.title")}
          </h2>
          <p className="text-gray-400">
            {t("alerts.page.summary", {
              filtered: filteredStats.filtered,
              unacknowledged: filteredStats.unacknowledged,
              critical: hookStats.critical,
            })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <KeyboardShortcutsHelp />
          <Tooltip
            title="Actualiser"
            description="Recharge immédiatement la liste des alertes depuis le serveur."
            position="top"
          >
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="w-4 h-4" />}
              onClick={() => {
                fetchData()
                toastSuccess('Alertes actualisées')
              }}
              aria-label="Actualiser"
            >
              Actualiser
            </Button>
          </Tooltip>
          <Tooltip
            title="Tout effacer"
            description="Supprime toutes les alertes du flux. Cette action est irréversible."
          >
            <Button
              variant="secondary"
              leftIcon={<Trash2 className="w-4 h-4" />}
              onClick={ctxClear}
              disabled={contextAlerts.length === 0}
            >
              {t("alerts.page.clearAll")}
            </Button>
          </Tooltip>
        </div>
      </div>

      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(v) => {
          setActiveTab(v as ActiveTab);
          if (v === "rules") setShowRules(true);
        }}
      />

      {activeTab === "feed" && (
        <>
          <FilterToolbar
            filters={filters}
            onFiltersChange={(newFilters) =>
              setFilters((prev) => ({ ...prev, ...newFilters }))
            }
            stats={filteredStats}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            soundEnabled={soundEnabled}
            onSoundToggle={() => setSoundEnabled(!soundEnabled)}
            desktopNotifications={desktopNotifications}
            onDesktopNotificationsToggle={() =>
              setDesktopNotifications(!desktopNotifications)
            }
            wsConnected={wsConnected}
          />

          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              {selectedAlerts.size > 0 && (
                <>
                  <span className="text-sm text-gray-400">
                    {t("alerts.page.selectedCount", {
                      count: selectedAlerts.size,
                    })}
                  </span>
                  <Tooltip
                    title="Acquitter la sélection"
                    description="Acquitte toutes les alertes actuellement sélectionnées."
                  >
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<CheckCheck className="w-4 h-4" />}
                      onClick={handleAcknowledgeAll}
                    >
                      {t("alerts.page.acknowledgeSelected")}
                    </Button>
                  </Tooltip>
                  <Tooltip
                    title="Exporter la sélection"
                    description="Télécharge les alertes sélectionnées au format CSV."
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Download className="w-4 h-4" />}
                      onClick={() => {
                        handleExport("csv");
                      }}
                    >
                      {t("alerts.page.export")}
                    </Button>
                  </Tooltip>
                  <Tooltip
                    title="Actions groupées"
                    description="Ouvre le menu des actions en masse : acquittement par sévérité, tout acquitter, export JSON/CSV."
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<MoreHorizontal className="w-4 h-4" />}
                      onClick={() => setShowBulkActions(true)}
                    >
                      {t("alerts.bulkModal.title")}
                    </Button>
                  </Tooltip>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Tooltip
                title={
                  sort.direction === "asc"
                    ? "Tri décroissant"
                    : "Tri croissant"
                }
                description="Inverse l'ordre de tri des alertes (croissant ↔ décroissant)."
              >
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setSort((prev) => ({
                      ...prev,
                      direction: prev.direction === "asc" ? "desc" : "asc",
                    }))
                  }
                  aria-label={
                    sort.direction === "asc"
                      ? t("alerts.page.sortDescending")
                      : t("alerts.page.sortAscending")
                  }
                >
                  {sort.direction === "asc" ? (
                    <ChevronUp className="w-5 h-5" />
                  ) : (
                    <ChevronDown className="w-5 h-5" />
                  )}
                </Button>
              </Tooltip>
              <Tooltip
                title="Champ de tri"
                description="Choisit le champ utilisé pour trier les alertes : date, sévérité, type ou source."
              >
                <Select
                  value={sort.field}
                  options={[
                    {
                      value: "timestamp",
                      label: t("alerts.page.sortFields.time"),
                    },
                    {
                      value: "severity",
                      label: t("alerts.page.sortFields.severity"),
                    },
                    { value: "type", label: t("alerts.page.sortFields.type") },
                    {
                      value: "source",
                      label: t("alerts.page.sortFields.source"),
                    },
                  ]}
                  onChange={(e) =>
                    setSort((prev) => ({
                      ...prev,
                      field: e.target.value as SortField,
                    }))
                  }
                  className="w-36"
                />
              </Tooltip>
            </div>
          </div>

          {alerts.length === 0 ? (
            <Card variant="glass" padding="xl" className="text-center">
              <Bell className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-1">
                {t("alerts.page.noAlerts")}
              </h3>
              <p className="text-gray-400 mb-4">
                {t("alerts.page.noAlertsDescription")}
              </p>
              <div className="flex items-center justify-center gap-2">
                <Tooltip
                  title="Voir un exemple"
                  description="Ouvre la fenêtre de détail avec une alerte d'exemple pour prévisualiser le rendu."
                >
                  <Button
                    variant="secondary"
                    leftIcon={<Eye className="w-4 h-4" />}
                    onClick={() => setDetailAlert(createSampleAlert())}
                  >
                    {t("alerts.page.viewSample", "Voir un exemple")}
                  </Button>
                </Tooltip>
              </div>
            </Card>
          ) : (
            <div
              ref={alertListRef}
              className="space-y-3"
              role="list"
              aria-label={t("alerts.page.tabs.feed")}
            >
              {alerts.map((alert, index) => (
                <ExpandableAlertRow
                  key={alert.id}
                  alert={alert}
                  index={index}
                  onAcknowledge={acknowledgeAlert}
                  onDismiss={dismissAlert}
                  onExpand={setExpandedAlert}
                  onViewDetail={handleViewDetail}
                  isExpanded={expandedAlert === alert.id}
                  selected={selectedAlerts.has(alert.id)}
                  onSelect={(id) =>
                    setSelectedAlerts((prev) => {
                      const n = new Set(prev);
                      n.has(id) ? n.delete(id) : n.add(id);
                      return n;
                    })
                  }
                  viewMode={viewMode}
                />
              ))}
            </div>
          )}

          <AlertDetailModal
            alert={detailAlert}
            isOpen={!!detailAlert}
            onClose={() => setDetailAlert(null)}
            onAcknowledge={acknowledgeAlert}
            onDismiss={dismissAlert}
            onAction={handleAlertAction}
          />

          <BulkActionsModal
            isOpen={showBulkActions}
            onClose={() => setShowBulkActions(false)}
            visibleAlerts={alerts}
            onAcknowledgeAll={handleAcknowledgeAll}
            onAcknowledgeBySeverity={handleAcknowledgeBySeverity}
            onExport={handleExport}
          />
        </>
      )}

      {activeTab === "stats" && (
        <StatsDashboard
          alerts={contextAlerts}
          timeRange={statsTimeRange}
          onTimeRangeChange={setStatsTimeRange}
        />
      )}

      {activeTab === "rules" && (
        <AlertRulesModal
          isOpen={showRules}
          onClose={() => setShowRules(false)}
        />
      )}
    </div>
  );
}
