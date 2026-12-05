import { useTranslation } from '@/hooks/useTranslation'
import { Kbd } from './Kbd'
import { Modal } from './Modal'

interface ShortcutsHelpProps {
  isOpen: boolean
  onClose: () => void
}

const shortcuts = [
  { key: 'Ctrl+F', label: 'components.shortcuts.focusSearch', description: 'components.shortcuts.focusSearchDesc' },
  { key: 'Ctrl+K', label: 'components.shortcuts.commandPalette', description: 'components.shortcuts.commandPaletteDesc' },
  { key: 'Esc', label: 'components.shortcuts.closeModals', description: 'components.shortcuts.closeModalsDesc' },
  { key: '?', label: 'components.shortcuts.showHelp', description: 'components.shortcuts.showHelpDesc' },
  { key: 'Ctrl+E', label: 'components.export.title', description: 'components.shortcuts.exportDesc' },
  { key: 'Ctrl+.', label: 'components.notifications.bell', description: 'components.shortcuts.notificationsDesc' },
]

export function ShortcutsHelp({ isOpen, onClose }: ShortcutsHelpProps) {
  const { t } = useTranslation()

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('components.shortcuts.title')}
      description={t('components.shortcuts.subtitle')}
      size="lg"
      closeOnEscape
    >
      <div className="space-y-4">
        <p className="text-sm text-gray-400">{t('components.shortcuts.hint')}</p>
        <div className="divide-y divide-border-dark/50">
          {shortcuts.map((shortcut) => (
            <div key={shortcut.key} className="flex items-center justify-between gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors group">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-white">{t(shortcut.label)}</span>
                <span className="text-xs text-gray-500">{t(shortcut.description)}</span>
              </div>
              <div className="flex items-center gap-2">
                {shortcut.key.split('+').map((part, index) => (
                  <Kbd key={index}>{part}</Kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}
