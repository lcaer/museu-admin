import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ListRenderItem,
} from 'react-native';
import { MIN_TOUCH, colors, fonts, radius, spacing, typography } from '../theme/theme';
import { usePaginatedList } from '../hooks/usePaginatedList';
import type { ListParams, Page } from '../types/api';
import { EmptyView, ErrorView, LoadingView } from './StateViews';

interface Props<T> {
  fetcher: (params: ListParams) => Promise<Page<T>>;
  keyExtractor: (item: T) => string;
  renderItem: ListRenderItem<T>;
  emptyMessage: string;
  /** Quando informado, exibe o campo de busca. */
  searchPlaceholder?: string;
  /** Quando informado, exibe o botão flutuante de cadastro (CTA mostarda). */
  onAdd?: () => void;
  addLabel?: string;
  pageSize?: number;
  /** Mudar este número recarrega a lista (ex.: depois de excluir um item). */
  reloadKey?: number;
}

/**
 * Tela de listagem reutilizável: busca, paginação, pull-to-refresh e
 * estados de carregamento / vazio / erro. Usada por todas as listas do módulo.
 */
export function ListScreen<T>({
  fetcher,
  keyExtractor,
  renderItem,
  emptyMessage,
  searchPlaceholder,
  onAdd,
  addLabel = 'Adicionar',
  pageSize = 10,
  reloadKey,
}: Props<T>) {
  const list = usePaginatedList<T>({
    fetcher,
    pageSize,
    searchable: !!searchPlaceholder,
    reloadKey,
  });

  const firstLoad = list.loading && list.items.length === 0;

  return (
    <View style={styles.container}>
      {searchPlaceholder ? (
        <View style={styles.searchRow}>
          <Ionicons name="search" size={20} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={list.searchText}
            onChangeText={list.setSearchText}
            placeholder={searchPlaceholder}
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel={searchPlaceholder}
          />
          {list.searchText.length > 0 && (
            <Pressable
              onPress={() => list.setSearchText('')}
              accessibilityRole="button"
              accessibilityLabel="Limpar busca"
              hitSlop={10}
            >
              <Ionicons name="close-circle" size={20} color={colors.textMuted} />
            </Pressable>
          )}
        </View>
      ) : null}

      {firstLoad ? (
        <LoadingView />
      ) : list.error && list.items.length === 0 ? (
        <ErrorView message={list.error} onRetry={list.retry} />
      ) : (
        <FlatList
          data={list.items}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          ListEmptyComponent={<EmptyView message={emptyMessage} />}
          ListHeaderComponent={
            list.error ? (
              <Text style={styles.inlineError} accessibilityRole="alert">
                {list.error}
              </Text>
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={list.refreshing}
              onRefresh={list.refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          keyboardShouldPersistTaps="handled"
        />
      )}

      {list.totalElements > 0 && (
        <View style={styles.pager}>
          <PagerButton
            label="Anterior"
            icon="chevron-back"
            disabled={list.page <= 1 || list.loading}
            onPress={() => list.goTo(list.page - 1)}
          />
          <Text
            style={typography.caption}
            accessibilityLiveRegion="polite"
          >{`Página ${list.page} de ${list.totalPages} · ${list.totalElements} ${
            list.totalElements === 1 ? 'item' : 'itens'
          }`}</Text>
          <PagerButton
            label="Próxima"
            icon="chevron-forward"
            iconAfter
            disabled={list.page >= list.totalPages || list.loading}
            onPress={() => list.goTo(list.page + 1)}
          />
        </View>
      )}

      {onAdd && (
        <Pressable
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel={addLabel}
          style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="add" size={26} color={colors.onCta} />
          <Text style={styles.fabText}>{addLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

function PagerButton({
  label,
  icon,
  iconAfter = false,
  disabled,
  onPress,
}: {
  label: string;
  icon: 'chevron-back' | 'chevron-forward';
  iconAfter?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const content = [
    !iconAfter && <Ionicons key="i" name={icon} size={18} color={colors.primary} />,
    <Text key="t" style={styles.pagerText}>
      {label}
    </Text>,
    iconAfter && <Ionicons key="i" name={icon} size={18} color={colors.primary} />,
  ];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`Página ${label.toLowerCase()}`}
      accessibilityState={{ disabled }}
      style={[styles.pagerBtn, disabled && { opacity: 0.4 }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    margin: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: MIN_TOUCH,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  searchInput: { flex: 1, ...typography.body, paddingVertical: spacing.sm },
  listContent: { padding: spacing.lg, paddingBottom: 110, flexGrow: 1 },
  inlineError: { ...typography.caption, color: colors.error, marginBottom: spacing.sm },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  pagerBtn: {
    minHeight: MIN_TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.xs,
  },
  pagerText: { fontFamily: fonts.medium, fontSize: 14, color: colors.primary },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.cta,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: { fontFamily: fonts.bold, fontSize: 15, color: colors.onCta },
});
