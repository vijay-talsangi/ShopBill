import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Keyboard,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { addItem, updateItem, ShoppingItem } from '../utils/database';
import { theme } from '../utils/theme';
import { formatBarcode } from '../utils/barcodeApi';

interface AddItemModalProps {
  visible: boolean;
  listId: number;
  editItem?: ShoppingItem | null;
  scannedBarcode?: string | null;
  scannedName?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddItemModal({
  visible,
  listId,
  editItem,
  scannedBarcode,
  scannedName,
  onClose,
  onSuccess,
}: AddItemModalProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [isLoading, setIsLoading] = useState(false);

  const isEditing = !!editItem;

  useEffect(() => {
    if (editItem) {
      setName(editItem.name);
      setPrice(editItem.price.toString());
      setQuantity(editItem.quantity.toString());
    } else if (scannedName) {
      setName(scannedName);
      setPrice('');
      setQuantity('1');
    } else {
      setName('');
      setPrice('');
      setQuantity('1');
    }
  }, [editItem, scannedName, visible]);

  const handleSave = async () => {
    const trimmedName = name.trim();
    const parsedPrice = parseFloat(price);
    const parsedQuantity = parseInt(quantity) || 1;

    if (!trimmedName) {
      Alert.alert('Error', 'Please enter a product name');
      return;
    }

    if (isNaN(parsedPrice) || parsedPrice < 0) {
      Alert.alert('Error', 'Please enter a valid price');
      return;
    }

    setIsLoading(true);
    try {
      if (isEditing && editItem) {
        await updateItem(editItem.id, trimmedName, parsedPrice, parsedQuantity);
      } else {
        await addItem(listId, trimmedName, parsedPrice, scannedBarcode || null);
      }
      handleClose();
      onSuccess();
    } catch (error) {
      console.error('Error saving item:', error);
      Alert.alert('Error', 'Failed to save item');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setName('');
    setPrice('');
    setQuantity('1');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modal}>
              <View style={styles.header}>
                <Text style={styles.title}>
                  {isEditing ? 'Edit Item' : 'Add Item'}
                </Text>
                <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                  <MaterialIcons name="close" size={24} color={theme.colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.content}>
                {(scannedBarcode || editItem?.barcode) && (
                  <View style={styles.barcodeDisplay}>
                    <MaterialIcons name="qr-code-2" size={20} color={theme.colors.primary} />
                    <Text style={styles.barcodeText}>
                      {formatBarcode(scannedBarcode || editItem?.barcode || '')}
                    </Text>
                  </View>
                )}

                <Text style={styles.label}>Product Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter product name"
                  placeholderTextColor={theme.colors.textMuted}
                  value={name}
                  onChangeText={setName}
                  autoFocus={!scannedName}
                  maxLength={100}
                />

                <Text style={styles.label}>Price (₹)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  placeholderTextColor={theme.colors.textMuted}
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                  autoFocus={!!scannedName}
                />

                {isEditing && (
                  <>
                    <Text style={styles.label}>Quantity</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="1"
                      placeholderTextColor={theme.colors.textMuted}
                      value={quantity}
                      onChangeText={setQuantity}
                      keyboardType="number-pad"
                    />
                  </>
                )}

                {price && !isNaN(parseFloat(price)) && (
                  <View style={styles.previewContainer}>
                    <MaterialIcons name="info-outline" size={16} color={theme.colors.textMuted} />
                    <Text style={styles.previewText}>
                      {isEditing
                        ? `Subtotal: ₹${(parseFloat(price) * (parseInt(quantity) || 1)).toFixed(2)}`
                        : `This item will be added at ₹${parseFloat(price).toFixed(2)}`}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleClose}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveButton, isLoading && styles.saveButtonDisabled]}
                  onPress={handleSave}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color={theme.colors.text} />
                  ) : (
                    <>
                      <MaterialIcons name="check" size={20} color={theme.colors.text} />
                      <Text style={styles.saveText}>
                        {isEditing ? 'Update' : 'Add Item'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  modal: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    width: '100%',
    maxWidth: 400,
    ...theme.shadows.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceLight,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  closeButton: {
    padding: theme.spacing.xs,
  },
  content: {
    padding: theme.spacing.lg,
  },
  barcodeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  barcodeText: {
    marginLeft: theme.spacing.sm,
    fontSize: 14,
    color: theme.colors.text,
    fontFamily: 'monospace',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  input: {
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: 16,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  previewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },
  previewText: {
    marginLeft: theme.spacing.sm,
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  actions: {
    flexDirection: 'row',
    padding: theme.spacing.lg,
    paddingTop: 0,
    gap: theme.spacing.md,
  },
  cancelButton: {
    flex: 1,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surfaceLight,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
});
