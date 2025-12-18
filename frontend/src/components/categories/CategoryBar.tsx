import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { InputCategoriesDialog } from './InputCategoriesDialog';
import styles from './CategoryBar.module.css';

export function CategoryBar() {
  const {
    inputCategories,
    customCategories,
    activeCategoryFilter,
    categorySearchQuery,
    setActiveCategoryFilter,
    setCategorySearchQuery,
  } = useAppStore();

  const [showCategoriesDialog, setShowCategoriesDialog] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  // Combine built-in and enabled custom categories
  const allCategories = [
    ...inputCategories,
    ...customCategories.filter(c => c.enabled),
  ];

  const handleCategoryClick = (categoryId: string) => {
    if (activeCategoryFilter === categoryId) {
      // Clicking same category deselects it (show all)
      setActiveCategoryFilter(null);
    } else {
      setActiveCategoryFilter(categoryId);
    }
  };

  const handleShowAll = () => {
    setActiveCategoryFilter(null);
    setCategorySearchQuery('');
    setShowSearch(false);
  };

  const handleSearchToggle = () => {
    if (showSearch) {
      setCategorySearchQuery('');
      setShowSearch(false);
    } else {
      setShowSearch(true);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setShowCategoriesDialog(true);
  };

  return (
    <>
      <div className={styles.categoryBar}>
        {/* Show All button (gray) */}
        <button
          className={`${styles.categoryButton} ${styles.showAll} ${activeCategoryFilter === null && !showSearch ? styles.active : ''}`}
          onClick={handleShowAll}
          title="Show all inputs"
        />

        {/* Category color buttons */}
        {allCategories.map((category) => (
          <button
            key={category.id}
            className={`${styles.categoryButton} ${activeCategoryFilter === category.id ? styles.active : ''}`}
            style={{ backgroundColor: category.color }}
            onClick={() => handleCategoryClick(category.id)}
            onContextMenu={handleContextMenu}
            title={category.name || `Category ${category.id}`}
          >
            {category.name && (
              <span className={styles.categoryLabel}>{category.name}</span>
            )}
          </button>
        ))}

        {/* Search button */}
        <button
          className={`${styles.searchButton} ${showSearch ? styles.active : ''}`}
          onClick={handleSearchToggle}
          title="Search inputs"
        >
          <Search size={14} />
        </button>

        {/* Search input (shown when search is active) */}
        {showSearch && (
          <div className={styles.searchContainer}>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search..."
              value={categorySearchQuery}
              onChange={(e) => setCategorySearchQuery(e.target.value)}
              autoFocus
            />
            {categorySearchQuery && (
              <button
                className={styles.clearSearch}
                onClick={() => setCategorySearchQuery('')}
              >
                <X size={12} />
              </button>
            )}
          </div>
        )}

        {/* Active category indicator line */}
        {activeCategoryFilter && activeCategoryFilter !== 'search' && (
          <div
            className={styles.activeIndicator}
            style={{
              backgroundColor: allCategories.find(c => c.id === activeCategoryFilter)?.color || '#666',
            }}
          />
        )}
      </div>

      {/* Categories configuration dialog */}
      {showCategoriesDialog && (
        <InputCategoriesDialog onClose={() => setShowCategoriesDialog(false)} />
      )}
    </>
  );
}
