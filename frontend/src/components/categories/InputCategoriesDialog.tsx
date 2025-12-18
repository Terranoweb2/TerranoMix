import { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { useAppStore, type InputCategory } from '../../stores/appStore';
import styles from './InputCategoriesDialog.module.css';

interface InputCategoriesDialogProps {
  onClose: () => void;
}

export function InputCategoriesDialog({ onClose }: InputCategoriesDialogProps) {
  const {
    inputCategories,
    customCategories,
    updateInputCategory,
    addCustomCategory,
    removeCustomCategory,
  } = useAppStore();

  const [editingColor, setEditingColor] = useState<string | null>(null);

  const handleNameChange = (category: InputCategory, name: string) => {
    updateInputCategory(category.id, { name });
  };

  const handleColorChange = (category: InputCategory, color: string) => {
    updateInputCategory(category.id, { color });
    setEditingColor(null);
  };

  const handleEnabledChange = (category: InputCategory, enabled: boolean) => {
    updateInputCategory(category.id, { enabled });
  };

  const handleAddCustomCategory = () => {
    if (customCategories.length >= 16) return;
    addCustomCategory('', '#333333');
  };

  const handleRemoveCustomCategory = (id: string) => {
    removeCustomCategory(id);
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Input Categories</h2>
          <button className={styles.closeButton} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className={styles.content}>
          {/* Built-in Categories */}
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Built-in Categories</h3>
            <div className={styles.categoryList}>
              {inputCategories.map((category) => (
                <div key={category.id} className={styles.categoryRow}>
                  <div
                    className={styles.colorSquare}
                    style={{ backgroundColor: category.color }}
                  />
                  <input
                    type="text"
                    className={styles.nameInput}
                    value={category.name}
                    onChange={(e) => handleNameChange(category, e.target.value)}
                    placeholder="Label (optional)"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Custom Categories */}
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>
              Custom Categories (double-click square to change colours)
            </h3>
            <div className={styles.categoryList}>
              {customCategories.map((category) => (
                <div key={category.id} className={styles.categoryRow}>
                  <input
                    type="checkbox"
                    className={styles.enabledCheckbox}
                    checked={category.enabled}
                    onChange={(e) => handleEnabledChange(category, e.target.checked)}
                  />
                  <div
                    className={styles.colorSquare}
                    style={{ backgroundColor: category.color }}
                    onDoubleClick={() => setEditingColor(category.id)}
                  >
                    {editingColor === category.id && (
                      <input
                        type="color"
                        className={styles.colorPicker}
                        value={category.color}
                        onChange={(e) => handleColorChange(category, e.target.value)}
                        onBlur={() => setEditingColor(null)}
                        autoFocus
                      />
                    )}
                  </div>
                  <input
                    type="text"
                    className={styles.nameInput}
                    value={category.name}
                    onChange={(e) => handleNameChange(category, e.target.value)}
                    placeholder="Category name"
                  />
                  <button
                    className={styles.deleteButton}
                    onClick={() => handleRemoveCustomCategory(category.id)}
                    title="Remove category"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}

              {/* Add new custom category button */}
              {customCategories.length < 16 && (
                <button
                  className={styles.addButton}
                  onClick={handleAddCustomCategory}
                >
                  <Plus size={14} />
                  <span>Add Custom Category</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <button className={styles.okButton} onClick={onClose}>
            OK
          </button>
          <button className={styles.cancelButton} onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
