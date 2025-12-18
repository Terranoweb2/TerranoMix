import { useState, useEffect, useRef } from 'react';
import { ChevronDown, Plus, FolderOpen, Save, Clock, Trash2, Edit2, Download, Upload, Package } from 'lucide-react';
import { usePresetsStore, type VideoFormat, type Preset } from '../../stores/presetsStore';
import { NewPresetDialog } from './NewPresetDialog';
import { OpenPresetDialog } from './OpenPresetDialog';
import { exportPresetAsBundle, importPresetFromBundle } from '../../utils/presetBundle';
import styles from './PresetBar.module.css';

export function PresetBar() {
  const {
    presets,
    currentPresetId,
    lastPresetId,
    isModified,
    createNewPreset,
    savePreset,
    savePresetAs,
    loadPreset,
    appendPreset,
    loadLastPreset,
    deletePreset,
    renamePreset,
    exportPreset,
    importPreset,
    loadPresetsFromStorage,
  } = usePresetsStore();

  const [showPresetMenu, setShowPresetMenu] = useState(false);
  const [showOpenMenu, setShowOpenMenu] = useState(false);
  const [showSaveAsDialog, setShowSaveAsDialog] = useState(false);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showOpenDialog, setShowOpenDialog] = useState(false);
  const [selectedPresetToOpen, setSelectedPresetToOpen] = useState<Preset | null>(null);
  const [newPresetName, setNewPresetName] = useState('');
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const menuRef = useRef<HTMLDivElement>(null);
  const openMenuRef = useRef<HTMLDivElement>(null);
  const saveAsMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bundleInputRef = useRef<HTMLInputElement>(null);
  const [showSaveAsMenu, setShowSaveAsMenu] = useState(false);

  // Load presets on mount
  useEffect(() => {
    loadPresetsFromStorage();
  }, [loadPresetsFromStorage]);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowPresetMenu(false);
      }
      if (openMenuRef.current && !openMenuRef.current.contains(e.target as Node)) {
        setShowOpenMenu(false);
      }
      if (saveAsMenuRef.current && !saveAsMenuRef.current.contains(e.target as Node)) {
        setShowSaveAsMenu(false);
        setShowSaveAsDialog(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentPreset = presets.find(p => p.id === currentPresetId);

  const handleNew = () => {
    setShowNewDialog(true);
    setShowPresetMenu(false);
  };

  const handleNewConfirm = (name: string, format: VideoFormat) => {
    createNewPreset(name, format);
    setShowNewDialog(false);
  };

  const handleSave = () => {
    savePreset();
  };

  const handleSaveAs = () => {
    if (newPresetName.trim()) {
      savePresetAs(newPresetName.trim());
      setNewPresetName('');
      setShowSaveAsDialog(false);
    }
  };

  const handleLoad = (id: string) => {
    const preset = presets.find(p => p.id === id);
    if (preset) {
      setSelectedPresetToOpen(preset);
      setShowOpenDialog(true);
      setShowOpenMenu(false);
    }
  };

  const handleOpenConfirm = (selectedSourceIds: string[]) => {
    if (selectedPresetToOpen) {
      loadPreset(selectedPresetToOpen.id, selectedSourceIds);
    }
    setShowOpenDialog(false);
    setSelectedPresetToOpen(null);
  };

  const handleAppendConfirm = (selectedSourceIds: string[]) => {
    if (selectedPresetToOpen) {
      appendPreset(selectedPresetToOpen.id, selectedSourceIds);
    }
    setShowOpenDialog(false);
    setSelectedPresetToOpen(null);
  };

  const handleLoadLast = () => {
    loadLastPreset();
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Supprimer ce préréglage ?')) {
      deletePreset(id);
    }
  };

  const handleStartRename = (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingPresetId(id);
    setEditingName(name);
  };

  const handleFinishRename = () => {
    if (editingPresetId && editingName.trim()) {
      renamePreset(editingPresetId, editingName.trim());
    }
    setEditingPresetId(null);
    setEditingName('');
  };

  const handleExport = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const json = exportPreset(id);
    const preset = presets.find(p => p.id === id);
    if (json && preset) {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${preset.name}.tmpreset`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check if it's a bundle file
      if (file.name.endsWith('.tmzip')) {
        const preset = await importPresetFromBundle(file);
        if (preset) {
          // Generate new ID and add "(importé)" suffix
          preset.id = Math.random().toString(36).substring(2, 11);
          preset.name = `${preset.name} (importé)`;
          preset.createdAt = new Date().toISOString();
          preset.updatedAt = new Date().toISOString();

          // Add to presets store manually
          usePresetsStore.setState((state) => ({
            presets: [...state.presets, preset],
          }));
          usePresetsStore.getState().savePresetsToStorage();
        }
      } else {
        // Regular JSON preset
        const reader = new FileReader();
        reader.onload = (ev) => {
          const content = ev.target?.result as string;
          importPreset(content);
        };
        reader.readAsText(file);
      }
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSaveAsBundle = async () => {
    const { currentPresetId, presets } = usePresetsStore.getState();
    // Use current preset or capture current state
    let presetToExport: Preset;

    if (currentPresetId) {
      const existing = presets.find(p => p.id === currentPresetId);
      if (existing) {
        presetToExport = existing;
      } else {
        return;
      }
    } else {
      // No current preset - create temporary one from current state
      const appState = usePresetsStore.getState();
      presetToExport = {
        id: 'temp',
        name: 'Untitled',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        sources: [],
        scenes: [],
        activeSceneId: '',
        streamingDestinations: [],
        streamingConfig: { width: 1920, height: 1080, fps: 30, bitrate: 4500 },
        recordingConfig: { width: 1920, height: 1080, fps: 30, format: 'mp4', quality: 'high' },
        titles: [],
        previewSourceId: null,
        programSourceId: null,
      };
    }

    try {
      const blob = await exportPresetAsBundle(presetToExport);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${presetToExport.name}.tmzip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export bundle:', error);
    }

    setShowSaveAsMenu(false);
  };

  return (
    <div className={styles.presetBar}>
      {/* Preset Button with dropdown */}
      <div className={styles.buttonContainer} ref={menuRef}>
        <button
          className={styles.presetButton}
          onClick={() => setShowPresetMenu(!showPresetMenu)}
        >
          <span>Preset</span>
          <ChevronDown size={12} />
        </button>

        {showPresetMenu && (
          <div className={styles.dropdownMenu}>
            <div className={styles.currentPreset}>
              {currentPreset ? (
                <>
                  <span className={styles.presetName}>{currentPreset.name}</span>
                  {isModified && <span className={styles.modifiedBadge}>*</span>}
                </>
              ) : (
                <span className={styles.noPreset}>Aucun préréglage</span>
              )}
            </div>
            <div className={styles.menuDivider} />
            <button className={styles.menuItem} onClick={handleNew}>
              <Plus size={14} />
              <span>Nouveau</span>
            </button>
            <button className={styles.menuItem} onClick={handleImport}>
              <Upload size={14} />
              <span>Importer...</span>
            </button>
          </div>
        )}
      </div>

      {/* New Button */}
      <button className={styles.actionButton} onClick={handleNew} title="Nouveau préréglage">
        New
      </button>

      {/* Open Button with dropdown */}
      <div className={styles.buttonContainer} ref={openMenuRef}>
        <button
          className={styles.actionButton}
          onClick={() => setShowOpenMenu(!showOpenMenu)}
        >
          <span>Open</span>
          <ChevronDown size={10} />
        </button>

        {showOpenMenu && (
          <div className={styles.dropdownMenu}>
            {presets.length === 0 ? (
              <div className={styles.emptyMessage}>Aucun préréglage sauvegardé</div>
            ) : (
              presets.map((preset) => (
                <div
                  key={preset.id}
                  className={`${styles.presetItem} ${preset.id === currentPresetId ? styles.active : ''}`}
                  onClick={() => handleLoad(preset.id)}
                >
                  {editingPresetId === preset.id ? (
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={handleFinishRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleFinishRename();
                        if (e.key === 'Escape') {
                          setEditingPresetId(null);
                          setEditingName('');
                        }
                      }}
                      className={styles.renameInput}
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <>
                      <span className={styles.presetItemName}>{preset.name}</span>
                      <div className={styles.presetItemActions}>
                        <button
                          className={styles.iconBtn}
                          onClick={(e) => handleStartRename(preset.id, preset.name, e)}
                          title="Renommer"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          className={styles.iconBtn}
                          onClick={(e) => handleExport(preset.id, e)}
                          title="Exporter"
                        >
                          <Download size={12} />
                        </button>
                        <button
                          className={styles.iconBtn}
                          onClick={(e) => handleDelete(preset.id, e)}
                          title="Supprimer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Save Button */}
      <button
        className={styles.actionButton}
        onClick={handleSave}
        title="Sauvegarder"
      >
        Save
      </button>

      {/* Save As Button with dropdown arrow */}
      <div className={styles.buttonContainer} ref={saveAsMenuRef}>
        <div className={styles.splitButton}>
          <button
            className={styles.actionButton}
            onClick={() => setShowSaveAsDialog(!showSaveAsDialog)}
          >
            Save As
          </button>
          <button
            className={styles.splitArrow}
            onClick={() => setShowSaveAsMenu(!showSaveAsMenu)}
          >
            <ChevronDown size={10} />
          </button>
        </div>

        {showSaveAsDialog && (
          <div className={styles.saveAsDialog}>
            <input
              type="text"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              placeholder="Nom du préréglage"
              className={styles.saveAsInput}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveAs();
                if (e.key === 'Escape') setShowSaveAsDialog(false);
              }}
            />
            <button className={styles.saveAsBtn} onClick={handleSaveAs}>
              <Save size={14} />
              Sauvegarder
            </button>
          </div>
        )}

        {showSaveAsMenu && (
          <div className={styles.dropdownMenu}>
            <button className={styles.menuItem} onClick={handleSaveAsBundle}>
              <Package size={14} />
              <span>Save As Bundle</span>
            </button>
          </div>
        )}
      </div>

      {/* Last Button */}
      <button
        className={styles.actionButton}
        onClick={handleLoadLast}
        disabled={!lastPresetId && presets.length === 0}
        title="Charger le dernier préréglage"
      >
        Last
      </button>

      {/* Hidden file input for import */}
      <input
        type="file"
        ref={fileInputRef}
        accept=".tmpreset,.tmzip,.json"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />

      {/* Current preset indicator */}
      {currentPreset && (
        <div className={styles.currentIndicator}>
          <span>{currentPreset.name}</span>
          {isModified && <span className={styles.modifiedDot} />}
        </div>
      )}

      {/* New Preset Dialog */}
      {showNewDialog && (
        <NewPresetDialog
          onClose={() => setShowNewDialog(false)}
          onConfirm={handleNewConfirm}
        />
      )}

      {/* Open Preset Dialog */}
      {showOpenDialog && selectedPresetToOpen && (
        <OpenPresetDialog
          preset={selectedPresetToOpen}
          onClose={() => {
            setShowOpenDialog(false);
            setSelectedPresetToOpen(null);
          }}
          onOpen={handleOpenConfirm}
          onAppend={handleAppendConfirm}
        />
      )}
    </div>
  );
}
