import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useFocusEffect, router, Stack } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import {
  getListById,
  getItems,
  updateItemQuantity,
  deleteItem,
  ShoppingList,
  ShoppingItem,
} from '../../utils/database';
import { theme } from '../../utils/theme';
import ItemCard from '../../components/ItemCard';
import AddItemModal from '../../components/AddItemModal';
import EmptyState from '../../components/EmptyState';

export default function ListDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const listId = parseInt(id || '0');

  const [list, setList] = useState<ShoppingList | null>(null);
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [fabExpanded, setFabExpanded] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [listData, itemsData] = await Promise.all([
        getListById(listId),
        getItems(listId),
      ]);
      setList(listData);
      setItems(itemsData);
    } catch (error) {
      console.error('Error loading list:', error);
    }
  }, [listId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
      setFabExpanded(false);
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleDeleteItem = (item: ShoppingItem) => {
    Alert.alert(
      'Delete Item',
      `Remove "${item.name}" from list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteItem(item.id);
              await loadData();
            } catch (error) {
              console.error('Error deleting item:', error);
            }
          },
        },
      ]
    );
  };

  const handleUpdateQuantity = async (item: ShoppingItem, newQuantity: number) => {
    if (newQuantity <= 0) {
      handleDeleteItem(item);
      return;
    }
    try {
      await updateItemQuantity(item.id, newQuantity);
      await loadData();
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  const handleEditItem = (item: ShoppingItem) => {
    setEditingItem(item);
    setModalVisible(true);
    setFabExpanded(false);
  };

  const handleAddManual = () => {
    setEditingItem(null);
    setModalVisible(true);
    setFabExpanded(false);
  };

  const handleScanBarcode = () => {
    setFabExpanded(false);
    router.push(`/scanner/${listId}`);
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toFixed(2)}`;
  };

  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: list?.name || 'List',
          headerRight: () => (
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => {
                if (list) {
                  Alert.alert(
                    'List Info',
                    `Name: ${list.name}\nDate: ${new Date(list.date).toLocaleDateString('en-IN')}\nItems: ${totalItems}\nTotal: ${formatCurrency(totalAmount)}`
                  );
                }
              }}
            >
              <MaterialIcons name="info-outline" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          ),
        }}
      />

      {/* Total Banner */}
      <View style={styles.totalBanner}>
        <View style={styles.totalInfo}>
          <View style={styles.totalItem}>
            <MaterialIcons name="shopping-cart" size={20} color={theme.colors.textMuted} />
            <Text style={styles.totalLabel}>Items</Text>
            <Text style={styles.totalValue}>{totalItems}</Text>
          </View>
        </View>
        <View style={styles.totalAmount}>
          <Text style={styles.grandTotalLabel}>Grand Total</Text>
          <Text style={styles.grandTotalValue}>{formatCurrency(totalAmount)}</Text>
        </View>
      </View>

      {/* Items List */}
      {items.length === 0 ? (
        <EmptyState
          icon="shopping-basket"
          title="No Items Yet"
          message="Tap the scan button to add products by barcode, or add them manually"
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <ItemCard
              item={item}
              onPress={() => handleEditItem(item)}
              onDelete={() => handleDeleteItem(item)}
              onUpdateQuantity={(qty) => handleUpdateQuantity(item, qty)}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
        />
      )}

      {/* FAB Menu */}
      {fabExpanded && (
        <View style={styles.fabMenu}>
          <TouchableOpacity
            style={styles.fabMenuItem}
            onPress={handleScanBarcode}
          >
            <MaterialIcons name="qr-code-scanner" size={24} color={theme.colors.text} />
            <Text style={styles.fabMenuText}>Scan Barcode</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.fabMenuItem}
            onPress={handleAddManual}
          >
            <MaterialIcons name="edit" size={24} color={theme.colors.text} />
            <Text style={styles.fabMenuText}>Add Manually</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, fabExpanded && styles.fabActive]}
        onPress={() => setFabExpanded(!fabExpanded)}
        activeOpacity={0.8}
      >
        <MaterialIcons
          name={fabExpanded ? 'close' : 'add'}
          size={28}
          color={theme.colors.text}
        />
      </TouchableOpacity>

      {/* Overlay when FAB expanded */}
      {fabExpanded && (
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setFabExpanded(false)}
        />
      )}

      {/* Add/Edit Item Modal */}
      <AddItemModal
        visible={modalVisible}
        listId={listId}
        editItem={editingItem}
        onClose={() => {
          setModalVisible(false);
          setEditingItem(null);
        }}
        onSuccess={() => {
          setModalVisible(false);
          setEditingItem(null);
          loadData();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerButton: {
    padding: theme.spacing.sm,
  },
  totalBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.md,
  },
  totalInfo: {
    flex: 1,
  },
  totalItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  totalLabel: {
    marginLeft: theme.spacing.xs,
    marginRight: theme.spacing.sm,
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  totalAmount: {
    alignItems: 'flex-end',
  },
  grandTotalLabel: {
    fontSize: 12,
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  grandTotalValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.secondary,
  },
  listContent: {
    padding: theme.spacing.md,
    paddingBottom: 100,
  },
  fab: {
    position: 'absolute',
    right: theme.spacing.lg,
    bottom: theme.spacing.xl,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    ...theme.shadows.lg,
  },
  fabActive: {
    backgroundColor: theme.colors.danger,
  },
  fabMenu: {
    position: 'absolute',
    right: theme.spacing.lg,
    bottom: theme.spacing.xl + 70,
    zIndex: 100,
  },
  fabMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.full,
    marginBottom: theme.spacing.sm,
    ...theme.shadows.md,
  },
  fabMenuText: {
    marginLeft: theme.spacing.sm,
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 50,
  },
});
