import { Pagination as BootstrapPagination } from "react-bootstrap";

interface Props {
  currentPage: number;
  totalPages: number;
  disabled: boolean;
  onPageChange: (page: number) => void;
}

export const Pagination = ({ currentPage, totalPages, disabled, onPageChange }: Props) => {
  if (totalPages < 2) return null;

  const firstVisible = Math.max(1, Math.min(currentPage - 1, totalPages - 2));
  const visiblePages = Array.from(
    { length: Math.min(3, totalPages) },
    (_, index) => firstVisible + index,
  );

  return (
    <nav aria-label="Страницы критериев" className="criteriaPagination">
      <BootstrapPagination size="sm" className="mb-0 justify-content-center">
        <BootstrapPagination.First
          aria-label="Первая страница"
          disabled={disabled || currentPage === 1}
          onClick={() => onPageChange(1)}
        />
        <BootstrapPagination.Prev
          aria-label="Предыдущая страница"
          disabled={disabled || currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
        />
        {visiblePages.map((page) => (
          <BootstrapPagination.Item
            key={page}
            active={page === currentPage}
            disabled={disabled}
            onClick={() => onPageChange(page)}
          >
            {page}
          </BootstrapPagination.Item>
        ))}
        <BootstrapPagination.Next
          aria-label="Следующая страница"
          disabled={disabled || currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        />
        <BootstrapPagination.Last
          aria-label="Последняя страница"
          disabled={disabled || currentPage === totalPages}
          onClick={() => onPageChange(totalPages)}
        />
      </BootstrapPagination>
    </nav>
  );
};
