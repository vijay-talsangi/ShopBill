import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { useFocusEffect, router, Stack } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { getLists, deleteList, ShoppingList } from '../utils/database';
import { theme } from '../utils/theme';
import ListCard from '../components/ListCard';
import AddListModal from '../components/AddListModal';
import EmptyState from '../components/EmptyState';

export default function HomeScreen() {
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const loadLists = useCallback(async () => {
    try {
      const data = await getLists();
      setLists(data);
    } catch (error) {
      console.error('Error loading lists:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLists();
    }, [loadLists])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLists();
    setRefreshing(false);
  };

  const handleDeleteList = (list: ShoppingList) => {
    Alert.alert(
      'Delete List',
      `Are you sure you want to delete "${list.name}"? All items in this list will be removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteList(list.id);
              await loadLists();
            } catch (error) {
              console.error('Error deleting list:', error);
            }
          },
        },
      ]
    );
  };

  const handleListPress = (list: ShoppingList) => {
    router.push(`/list/${list.id}`);
  };

  const handleCreateList = () => {
    setModalVisible(false);
    loadLists();
  };

  const getTotalStats = () => {
    const totalLists = lists.length;
    const totalItems = lists.reduce((sum, list) => sum + (list.item_count || 0), 0);
    const totalAmount = lists.reduce((sum, list) => sum + (list.total_amount || 0), 0);
    return { totalLists, totalItems, totalAmount };
  };

  const stats = getTotalStats();

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.background} />

      {/* Premium Header with Gradient */}
      <View style={styles.headerContainer}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.title}>ShopBill</Text>
          </View>
          <View style={styles.logoContainer}>
            <MaterialIcons name="receipt-long" size={32} color={theme.colors.primary} />
          </View>
        </View>
        <Text style={styles.subtitle}>
          Scan & track your shopping before checkout
        </Text>

        {/* Stats Cards */}
        {lists.length > 0 && (
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <MaterialIcons name="list-alt" size={24} color={theme.colors.primary} />
              <Text style={styles.statValue}>{stats.totalLists}</Text>
              <Text style={styles.statLabel}>Lists</Text>
            </View>
            <View style={[styles.statCard, styles.statCardMiddle]}>
              <MaterialIcons name="shopping-cart" size={24} color={theme.colors.secondary} />
              <Text style={styles.statValue}>{stats.totalItems}</Text>
              <Text style={styles.statLabel}>Items</Text>
            </View>
            <View style={styles.statCard}>
              <MaterialIcons name="account-balance-wallet" size={24} color={theme.colors.warning} />
              <Text style={styles.statValue}>₹{stats.totalAmount.toFixed(0)}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
          </View>
        )}
      </View>

      {/* Section Title */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your Shopping Lists</Text>
        {lists.length > 0 && (
          <Text style={styles.sectionCount}>{lists.length} {lists.length === 1 ? 'list' : 'lists'}</Text>
        )}
      </View>

      {/* Lists */}
      {lists.length === 0 ? (
        <EmptyState
          icon="receipt-long"
          title="No Shopping Lists Yet"
          message="Create your first shopping list and start scanning products to track your spending before checkout!"
        />
      ) : (
        <FlatList
          data={lists}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <ListCard
              list={item}
              onPress={() => handleListPress(item)}
              onDelete={() => handleDeleteList(item)}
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
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.8}
      >
        <View style={styles.fabInner}>
          <MaterialIcons name="add" size={28} color={theme.colors.text} />
        </View>
      </TouchableOpacity>

      {/* Add List Modal */}
      <AddListModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSuccess={handleCreateList}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerContainer: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 60,
    paddingBottom: theme.spacing.lg,
    borderBottomLeftRadius: theme.borderRadius.xl,
    borderBottomRightRadius: theme.borderRadius.xl,
    ...theme.shadows.lg,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greeting: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: 2,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: theme.colors.text,
    letterSpacing: -1,
  },
  logoContainer: {
    width: 56,
    height: 56,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sm,
  },
  statsContainer: {
    flexDirection: 'row',
    marginTop: theme.spacing.lg,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  statCardMiddle: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: theme.colors.surfaceLight,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: theme.spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
  },
  sectionCount: {
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  listContent: {
    padding: theme.spacing.md,
    paddingBottom: 100,
  },
  fab: {
    position: 'absolute',
    right: theme.spacing.lg,
    bottom: theme.spacing.xl,
    ...theme.shadows.lg,
  },
  fabInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
