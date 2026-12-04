import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { describeError } from '../api/errors';
import type { ListParams, Page } from '../types/api';
import { useDebouncedValue } from './useDebouncedValue';

interface Options<T> {
  fetcher: (params: ListParams) => Promise<Page<T>>;
  pageSize?: number;
  /** Habilita o campo de busca textual (parâmetro `search` da API). */
  searchable?: boolean;
  /** Mudar este número força um recarregamento (ex.: depois de excluir um item). */
  reloadKey?: number;
}

/**
 * Listagem paginada com busca (RF01, RN06).
 * - Recarrega quando a tela volta ao foco (ex.: depois de cadastrar um item).
 * - Descarta respostas atrasadas quando a página ou a busca mudam durante a requisição.
 */
export function usePaginatedList<T>({
  fetcher,
  pageSize = 10,
  searchable = false,
  reloadKey = 0,
}: Options<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useDebouncedValue(searchText.trim(), 400);
  const requestId = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const load = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' = 'initial') => {
      const id = ++requestId.current;
      if (mode === 'refresh') setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const result = await fetcherRef.current({
          page: targetPage,
          pageSize,
          search: searchable ? search : undefined,
        });
        if (id !== requestId.current) return;
        setItems(result.content);
        setPage(result.page || targetPage);
        setTotalPages(Math.max(result.totalPages, 1));
        setTotalElements(result.totalElements);
      } catch (e) {
        if (id !== requestId.current) return;
        setError(describeError(e));
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [pageSize, search, searchable],
  );

  // Nova busca volta para a página 1.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setPage(1);
    void load(1);
  }, [search, load]);

  // Ao focar a tela: recarrega a página atual. O callback é estável (usa refs) para que
  // mudar a busca não dispare um segundo carregamento, com a página antiga, por este efeito.
  const pageRef = useRef(page);
  pageRef.current = page;
  const loadRef = useRef(load);
  loadRef.current = load;
  useFocusEffect(
    useCallback(() => {
      void loadRef.current(pageRef.current);
    }, []),
  );

  // Recarrega a página atual quando o chamador muda o reloadKey.
  const lastReloadKey = useRef(reloadKey);
  useEffect(() => {
    if (lastReloadKey.current === reloadKey) return;
    lastReloadKey.current = reloadKey;
    void loadRef.current(pageRef.current);
  }, [reloadKey]);

  return {
    items,
    page,
    totalPages,
    totalElements,
    searchText,
    setSearchText,
    loading,
    refreshing,
    error,
    goTo: (p: number) => load(Math.min(Math.max(p, 1), totalPages)),
    refresh: () => load(page, 'refresh'),
    retry: () => load(page),
  };
}
