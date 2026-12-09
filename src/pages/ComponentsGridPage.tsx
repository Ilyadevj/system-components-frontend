import { useEffect } from "react";
import type { FC, FormEvent } from "react";
import { Alert, Form, Button, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import type { RootState, AppDispatch } from "../store";
import {
  fetchComponentsList,
  toggleGroup,
  applyFilters,
  resetFilters,
  deleteComponentAsync,
  setPage,
} from "../slices/componentsSlice";
import { ROUTES } from "../Routes";
import { isMockMode } from "../modules/dataMode";
import { ComponentCard } from "../components/ComponentCard";

const ARCH_LAYERS = ["Шлюзы", "Бэкенд", "Базы данных", "Кэш", "Хранилище"];

export const ComponentsGridPage: FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const { items, loading, filters, error, page, hasNextPage } = useSelector(
    (state: RootState) => state.components
  );
  const { isAuthenticated } = useSelector((state: RootState) => state.user);

  // Загрузка компонентов через Redux Thunk при монтировании
  useEffect(() => {
    dispatch(fetchComponentsList());
  }, [dispatch]);

  const handleApplyFilter = (e?: FormEvent) => {
    e?.preventDefault();
    dispatch(applyFilters());
    dispatch(fetchComponentsList());
  };

  const handleResetFilter = () => {
    dispatch(resetFilters());
    dispatch(fetchComponentsList());
  };

  const handleCardClick = (componentId: number) => {
    navigate(`${ROUTES.FEED}/${componentId}`);
  };

  const handlePage = (nextPage: number) => {
    dispatch(setPage(nextPage));
    void dispatch(fetchComponentsList());
  };

  const handleDeleteCard = async (componentId: number) => {
    const action = await dispatch(deleteComponentAsync(componentId));
    if (!isMockMode && deleteComponentAsync.fulfilled.match(action)) {
      handlePage(items.length === 1 && page > 1 ? page - 1 : page);
    }
  };

  const isFilterActive = filters.selectedGroups.length > 0;

  return (
    <>
      {/* ФИЛЬТР СЛОЕВ АРХИТЕКТУРЫ (ТОЛЬКО ЧЕКБОКСЫ) */}
      <Form onSubmit={handleApplyFilter} className="filter-box">
        <div className="filter-header-label">Фильтры слоев архитектуры:</div>

        <div className="filter-row" style={{ marginBottom: "12px" }}>
          <div className="checkbox-group">
            {ARCH_LAYERS.map((groupName) => (
              <label key={groupName} className="checkbox-label">
                <input
                  type="checkbox"
                  name="groups"
                  value={groupName}
                  checked={filters.selectedGroups.includes(groupName)}
                  onChange={() => dispatch(toggleGroup(groupName))}
                  disabled={loading}
                />
                <span>{groupName}</span>
              </label>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <Button type="submit" className="apply-btn" disabled={loading}>
            {loading ? <Spinner animation="border" size="sm" /> : "Применить"}
          </Button>
          {isFilterActive && (
            <Button
              type="button"
              className="apply-btn"
              style={{ background: "rgba(255, 255, 255, 0.1)" }}
              onClick={handleResetFilter}
              disabled={loading}
            >
              Сбросить
            </Button>
          )}
        </div>
      </Form>

      {error && <Alert variant="danger" className="mx-3" role="alert">{error}</Alert>}

      {(page > 1 || hasNextPage) && (
        <nav className="catalog-pages" aria-label="Страницы каталога">
          <Button size="sm" onClick={() => handlePage(page - 1)} disabled={loading || page === 1}>Назад</Button>
          <span aria-current="page">Страница {page}</span>
          <Button size="sm" onClick={() => handlePage(page + 1)} disabled={loading || !hasNextPage}>Далее</Button>
        </nav>
      )}

      {/* СЕТКА КАРТОЧЕК */}
      <div className="cards-grid">
        {items.length > 0 ? (
          items.map((item) => (
            <ComponentCard
              key={item.id}
              onClick={() => handleCardClick(item.id)}
              onDelete={
                isAuthenticated && item.isCreator ? () => handleDeleteCard(item.id) : undefined
              }
              {...item}
            />
          ))
        ) : (
          <div className="empty-state">
            Нет опубликованных компонентов по выбранному фильтру
          </div>
        )}
      </div>
    </>
  );
};

export default ComponentsGridPage;
