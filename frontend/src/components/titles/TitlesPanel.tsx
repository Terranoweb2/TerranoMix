import {
  Type,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Copy,
} from 'lucide-react';
import { useTitlesStore, createDefaultLowerThird } from '../../stores/titlesStore';
import styles from './TitlesPanel.module.css';

interface TitlesPanelProps {
  onEditTitle: (id: string) => void;
}

export function TitlesPanel({ onEditTitle }: TitlesPanelProps) {
  const {
    titles,
    activeTitleId,
    addTitle,
    removeTitle,
    duplicateTitle,
    showTitle,
    hideTitle,
    hideAllTitles,
  } = useTitlesStore();

  const handleAddTitle = () => {
    const newTitle = createDefaultLowerThird(`Title ${titles.length + 1}`);
    const id = addTitle(newTitle);
    onEditTitle(id);
  };

  const handleToggleVisibility = (id: string, isVisible: boolean) => {
    if (isVisible) {
      hideTitle(id);
    } else {
      showTitle(id);
    }
  };

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3>
          <Type size={16} />
          Titles
        </h3>
        <div className={styles.headerActions}>
          {titles.some((t) => t.isVisible) && (
            <button
              className={styles.hideAllButton}
              onClick={hideAllTitles}
              title="Hide All Titles"
            >
              <EyeOff size={14} />
            </button>
          )}
          <button className={styles.addButton} onClick={handleAddTitle} title="Add Title">
            <Plus size={16} />
          </button>
        </div>
      </div>

      <div className={styles.titlesList}>
        {titles.length === 0 ? (
          <div className={styles.emptyState}>
            <Type size={32} />
            <p>No titles yet</p>
            <button onClick={handleAddTitle}>
              <Plus size={14} />
              Create Title
            </button>
          </div>
        ) : (
          titles.map((title) => (
            <div
              key={title.id}
              className={`${styles.titleItem} ${title.isVisible ? styles.visible : ''} ${
                activeTitleId === title.id ? styles.active : ''
              }`}
            >
              <button
                className={styles.visibilityButton}
                onClick={() => handleToggleVisibility(title.id, title.isVisible)}
                title={title.isVisible ? 'Hide' : 'Show'}
              >
                {title.isVisible ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>

              <div className={styles.titleInfo} onClick={() => showTitle(title.id)}>
                <span className={styles.titleName}>{title.name}</span>
                <span className={styles.titlePreview}>
                  {title.line1 || 'Empty title'}
                </span>
              </div>

              <div className={styles.titleActions}>
                <button
                  onClick={() => onEditTitle(title.id)}
                  title="Edit"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  onClick={() => duplicateTitle(title.id)}
                  title="Duplicate"
                >
                  <Copy size={14} />
                </button>
                <button
                  onClick={() => removeTitle(title.id)}
                  title="Delete"
                  className={styles.deleteButton}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {titles.length > 0 && (
        <div className={styles.quickActions}>
          <span className={styles.hint}>Click eye to show/hide • Click title to quick show</span>
        </div>
      )}
    </div>
  );
}
