import { useState } from 'react';
import {
  X,
  Type,
  Palette,
  Move,
  Play,
  ChevronDown,
} from 'lucide-react';
import {
  useTitlesStore,
  type LowerThird,
  type TitleStyle,
  type TitleAnimation,
} from '../../stores/titlesStore';
import { LowerThird as LowerThirdPreview } from './LowerThird';
import styles from './TitleEditor.module.css';

interface TitleEditorProps {
  title: LowerThird;
  onUpdate: (updates: Partial<LowerThird>) => void;
  onClose: () => void;
}

const ANIMATION_OPTIONS: { value: TitleAnimation; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'fade', label: 'Fade' },
  { value: 'slide-left', label: 'Slide Left' },
  { value: 'slide-right', label: 'Slide Right' },
  { value: 'slide-up', label: 'Slide Up' },
  { value: 'slide-down', label: 'Slide Down' },
  { value: 'scale', label: 'Scale' },
  { value: 'typewriter', label: 'Typewriter' },
];

const FONT_OPTIONS = [
  'Inter, sans-serif',
  'Roboto, sans-serif',
  'Open Sans, sans-serif',
  'Montserrat, sans-serif',
  'Oswald, sans-serif',
  'Arial, sans-serif',
  'Georgia, serif',
  'Times New Roman, serif',
];

export function TitleEditor({ title, onUpdate, onClose }: TitleEditorProps) {
  const { templates, applyTemplate } = useTitlesStore();
  const [activeTab, setActiveTab] = useState<'content' | 'style' | 'animation'>('content');
  const [editingLine, setEditingLine] = useState<1 | 2>(1);
  const [previewVisible, setPreviewVisible] = useState(false);

  const titleId = title.id;

  const currentStyle = editingLine === 1 ? title.line1Style : title.line2Style;

  const updateLineStyle = (updates: Partial<TitleStyle>) => {
    if (editingLine === 1) {
      onUpdate({ line1Style: { ...title.line1Style, ...updates } });
    } else {
      onUpdate({ line2Style: { ...title.line2Style, ...updates } });
    }
  };

  const handlePreview = () => {
    setPreviewVisible(true);
    setTimeout(() => setPreviewVisible(false), title.animation.duration + 2000);
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.editor}>
        <div className={styles.header}>
          <h2>
            <Type size={20} />
            Edit Title
          </h2>
          <button className={styles.closeButton} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Preview Area */}
        <div className={styles.previewArea}>
          <div className={styles.previewCanvas}>
            <LowerThirdPreview
              title={{ ...title, isVisible: previewVisible }}
              scale={0.5}
            />
          </div>
          <button className={styles.previewButton} onClick={handlePreview}>
            <Play size={16} />
            Preview Animation
          </button>
        </div>

        {/* Tabs */}
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'content' ? styles.active : ''}`}
            onClick={() => setActiveTab('content')}
          >
            <Type size={16} />
            Content
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'style' ? styles.active : ''}`}
            onClick={() => setActiveTab('style')}
          >
            <Palette size={16} />
            Style
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'animation' ? styles.active : ''}`}
            onClick={() => setActiveTab('animation')}
          >
            <Move size={16} />
            Animation
          </button>
        </div>

        <div className={styles.content}>
          {activeTab === 'content' && (
            <div className={styles.contentTab}>
              <div className={styles.formGroup}>
                <label>Title Name</label>
                <input
                  type="text"
                  value={title.name}
                  onChange={(e) => onUpdate({ name: e.target.value })}
                />
              </div>

              <div className={styles.formGroup}>
                <label>Line 1 (Main Title)</label>
                <input
                  type="text"
                  value={title.line1}
                  onChange={(e) => onUpdate({ line1: e.target.value })}
                  placeholder="Enter main title text"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Line 2 (Subtitle)</label>
                <input
                  type="text"
                  value={title.line2}
                  onChange={(e) => onUpdate({ line2: e.target.value })}
                  placeholder="Enter subtitle text"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Template</label>
                <div className={styles.templateGrid}>
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      className={`${styles.templateButton} ${
                        title.template === template.id ? styles.selected : ''
                      }`}
                      onClick={() => applyTemplate(titleId, template.id)}
                      title={template.name}
                    >
                      <span className={styles.templateIcon}>{template.preview}</span>
                      <span className={styles.templateName}>{template.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Position</label>
                <div className={styles.positionInputs}>
                  <div className={styles.inputWithLabel}>
                    <span>X</span>
                    <input
                      type="number"
                      value={title.position.x}
                      onChange={(e) =>
                        onUpdate({
                          position: { ...title.position, x: parseInt(e.target.value) || 0 },
                        })
                      }
                    />
                  </div>
                  <div className={styles.inputWithLabel}>
                    <span>Y</span>
                    <input
                      type="number"
                      value={title.position.y}
                      onChange={(e) =>
                        onUpdate({
                          position: { ...title.position, y: parseInt(e.target.value) || 0 },
                        })
                      }
                    />
                  </div>
                  <div className={styles.inputWithLabel}>
                    <span>Width</span>
                    <input
                      type="number"
                      value={title.width}
                      onChange={(e) =>
                        onUpdate({ width: parseInt(e.target.value) || 300 })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'style' && (
            <div className={styles.styleTab}>
              <div className={styles.lineSelector}>
                <button
                  className={`${styles.lineSelectorBtn} ${editingLine === 1 ? styles.active : ''}`}
                  onClick={() => setEditingLine(1)}
                >
                  Line 1 Style
                </button>
                <button
                  className={`${styles.lineSelectorBtn} ${editingLine === 2 ? styles.active : ''}`}
                  onClick={() => setEditingLine(2)}
                >
                  Line 2 Style
                </button>
              </div>

              <div className={styles.styleSection}>
                <h4>Typography</h4>

                <div className={styles.formGroup}>
                  <label>Font</label>
                  <div className={styles.selectWrapper}>
                    <select
                      value={currentStyle.fontFamily}
                      onChange={(e) => updateLineStyle({ fontFamily: e.target.value })}
                    >
                      {FONT_OPTIONS.map((font) => (
                        <option key={font} value={font}>
                          {font.split(',')[0]}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} />
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Size</label>
                    <input
                      type="number"
                      value={currentStyle.fontSize}
                      onChange={(e) =>
                        updateLineStyle({ fontSize: parseInt(e.target.value) || 24 })
                      }
                      min={8}
                      max={120}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Weight</label>
                    <div className={styles.selectWrapper}>
                      <select
                        value={currentStyle.fontWeight}
                        onChange={(e) =>
                          updateLineStyle({ fontWeight: parseInt(e.target.value) })
                        }
                      >
                        <option value={300}>Light</option>
                        <option value={400}>Regular</option>
                        <option value={500}>Medium</option>
                        <option value={600}>Semi Bold</option>
                        <option value={700}>Bold</option>
                        <option value={800}>Extra Bold</option>
                      </select>
                      <ChevronDown size={16} />
                    </div>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Text Transform</label>
                  <div className={styles.buttonGroup}>
                    {(['none', 'uppercase', 'lowercase', 'capitalize'] as const).map((transform) => (
                      <button
                        key={transform}
                        className={`${styles.optionBtn} ${
                          currentStyle.textTransform === transform ? styles.active : ''
                        }`}
                        onClick={() => updateLineStyle({ textTransform: transform })}
                      >
                        {transform === 'none' ? 'Aa' : transform === 'uppercase' ? 'AA' : transform === 'lowercase' ? 'aa' : 'Aa'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={styles.styleSection}>
                <h4>Colors</h4>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Text Color</label>
                    <input
                      type="color"
                      value={currentStyle.color}
                      onChange={(e) => updateLineStyle({ color: e.target.value })}
                      className={styles.colorInput}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Background</label>
                    <input
                      type="color"
                      value={currentStyle.backgroundColor}
                      onChange={(e) => updateLineStyle({ backgroundColor: e.target.value })}
                      className={styles.colorInput}
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Background Opacity</label>
                  <div className={styles.sliderGroup}>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={currentStyle.backgroundOpacity}
                      onChange={(e) =>
                        updateLineStyle({ backgroundOpacity: parseFloat(e.target.value) })
                      }
                      className={styles.slider}
                    />
                    <span>{Math.round(currentStyle.backgroundOpacity * 100)}%</span>
                  </div>
                </div>
              </div>

              <div className={styles.styleSection}>
                <h4>Effects</h4>

                <div className={styles.formGroup}>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={currentStyle.textShadow}
                      onChange={(e) => updateLineStyle({ textShadow: e.target.checked })}
                    />
                    Text Shadow
                  </label>
                </div>

                {currentStyle.textShadow && (
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Shadow Color</label>
                      <input
                        type="color"
                        value={currentStyle.textShadowColor.startsWith('rgba')
                          ? '#000000'
                          : currentStyle.textShadowColor}
                        onChange={(e) => updateLineStyle({ textShadowColor: e.target.value })}
                        className={styles.colorInput}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Blur</label>
                      <input
                        type="number"
                        value={currentStyle.textShadowBlur}
                        onChange={(e) =>
                          updateLineStyle({ textShadowBlur: parseInt(e.target.value) || 0 })
                        }
                        min={0}
                        max={20}
                      />
                    </div>
                  </div>
                )}

                <div className={styles.formGroup}>
                  <label>Border Radius</label>
                  <input
                    type="number"
                    value={currentStyle.borderRadius}
                    onChange={(e) =>
                      updateLineStyle({ borderRadius: parseInt(e.target.value) || 0 })
                    }
                    min={0}
                    max={50}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'animation' && (
            <div className={styles.animationTab}>
              <div className={styles.formGroup}>
                <label>Animation In</label>
                <div className={styles.selectWrapper}>
                  <select
                    value={title.animation.in}
                    onChange={(e) =>
                      onUpdate({
                        animation: { ...title.animation, in: e.target.value as TitleAnimation },
                      })
                    }
                  >
                    {ANIMATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Animation Out</label>
                <div className={styles.selectWrapper}>
                  <select
                    value={title.animation.out}
                    onChange={(e) =>
                      onUpdate({
                        animation: { ...title.animation, out: e.target.value as TitleAnimation },
                      })
                    }
                  >
                    {ANIMATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Duration (ms)</label>
                <input
                  type="number"
                  value={title.animation.duration}
                  onChange={(e) =>
                    onUpdate({
                      animation: { ...title.animation, duration: parseInt(e.target.value) || 500 },
                    })
                  }
                  min={100}
                  max={3000}
                  step={100}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={title.autoHide}
                    onChange={(e) => onUpdate({ autoHide: e.target.checked })}
                  />
                  Auto-hide after duration
                </label>
              </div>

              {title.autoHide && (
                <div className={styles.formGroup}>
                  <label>Auto-hide Duration (ms)</label>
                  <input
                    type="number"
                    value={title.autoHideDuration}
                    onChange={(e) =>
                      onUpdate({ autoHideDuration: parseInt(e.target.value) || 5000 })
                    }
                    min={1000}
                    max={60000}
                    step={1000}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
