import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { ShoppingItem } from '../utils/database';
import { theme } from '../utils/theme';
import { formatBarcode } from '../utils/barcodeApi';

interface ItemCardProps {
  item: ShoppingItem;
  onPress: () => void;
  onDelete: () => void;
  onUpdateQuantity: (newQuantity: number) => void;
}

export default function ItemCard({ item, onPress, onDelete, onUpdateQuantity }: ItemCardProps) {
  const formatCurrency = (amount: number) => {
    return `₹${amount.toFixed(2)}`;
  };

  const subtotal = item.price * item.quantity;

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      onLongPress={onDelete}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={2}>
            {item.name}
          </Text>
          <TouchableOpacity style={styles.deleteButton} onPress={onDelete}>
            <MaterialIcons name="close" size={18} color={theme.colors.danger} />
          </TouchableOpacity>
        </View>

        {item.barcode && (
          <View style={styles.barcodeContainer}>
            <MaterialIcons name="qr-code-2" size={14} color={theme.colors.textMuted} />
            <Text style={styles.barcode}>{formatBarcode(item.barcode)}</Text>
          </View>
        )}

        <View style={styles.footer}>
          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>Price:</Text>
            <Text style={styles.price}>{formatCurrency(item.price)}</Text>
          </View>

          <View style={styles.quantityContainer}>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => onUpdateQuantity(item.quantity - 1)}
            >
              <MaterialIcons name="remove" size={18} color={theme.colors.text} />
            </TouchableOpacity>
            <Text style={styles.quantity}>{item.quantity}</Text>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => onUpdateQuantity(item.quantity + 1)}
            >
              <MaterialIcons name="add" size={18} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.subtotalContainer}>
            <Text style={styles.subtotalLabel}>Subtotal:</Text>
            <Text style={styles.subtotal}>{formatCurrency(subtotal)}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
    ...theme.shadows.sm,
  },
  content: {
    padding: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginRight: theme.spacing.sm,
  },
  deleteButton: {
    padding: theme.spacing.xs,
  },
  barcodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  barcode: {
    marginLeft: theme.spacing.xs,
    fontSize: 12,
    color: theme.colors.textMuted,
    fontFamily: 'monospace',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.surfaceLight,
  },
  priceContainer: {
    flex: 1,
  },
  priceLabel: {
    fontSize: 11,
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
  },
  price: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.xs,
  },
  quantityButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantity: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    minWidth: 30,
    textAlign: 'center',
  },
  subtotalContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  subtotalLabel: {
    fontSize: 11,
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
  },
  subtotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.secondary,
  },
});
