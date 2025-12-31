import { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Vibration,
} from 'react-native';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { MaterialIcons } from '@expo/vector-icons';
import { lookupBarcode } from '../../utils/barcodeApi';
import { theme } from '../../utils/theme';
import AddItemModal from '../../components/AddItemModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SCAN_AREA_SIZE = SCREEN_WIDTH * 0.75;

export default function ScannerScreen() {
  const { listId } = useLocalSearchParams<{ listId: string }>();
  const parsedListId = parseInt(listId || '0');

  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);
  const [scannedName, setScannedName] = useState('');
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [scanCount, setScanCount] = useState(0);

  const lastScannedRef = useRef<string | null>(null);

  const handleBarcodeScanned = async (result: BarcodeScanningResult) => {
    if (scanned || isLoading || result.data === lastScannedRef.current) {
      return;
    }

    Vibration.vibrate(100);
    lastScannedRef.current = result.data;
    setScanned(true);
    setIsLoading(true);

    try {
      const productInfo = await lookupBarcode(result.data);
      setScannedBarcode(result.data);
      setScannedName(productInfo.found ? productInfo.name : '');
      setModalVisible(true);
    } catch (error) {
      console.error('Error looking up barcode:', error);
      setScannedBarcode(result.data);
      setScannedName('');
      setModalVisible(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleModalClose = () => {
    setModalVisible(false);
    setScannedBarcode(null);
    setScannedName('');
    setScanned(false);
    lastScannedRef.current = null;
  };

  const handleSuccess = () => {
    setScanCount(prev => prev + 1);
    handleModalClose();
  };

  const handleGoBack = () => {
    router.back();
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Scan Barcode', headerShown: false }} />
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Scan Barcode', headerShown: false }} />
        <View style={styles.permissionContainer}>
          <View style={styles.permissionIcon}>
            <MaterialIcons name="camera-alt" size={64} color={theme.colors.primary} />
          </View>
          <Text style={styles.permissionTitle}>Camera Access Required</Text>
          <Text style={styles.permissionText}>
            ShopBill needs camera access to scan product barcodes.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <MaterialIcons name="check" size={20} color={theme.colors.text} />
            <Text style={styles.permissionButtonText}>Allow Camera Access</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Scan Barcode', headerShown: false }} />
      
      {/* Camera - no children */}
      <CameraView
        style={styles.camera}
        facing="back"
        enableTorch={flashEnabled}
        barcodeScannerSettings={{
          barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'],
        }}
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
      />

      {/* Overlay with absolute positioning */}
      <View style={styles.overlayContainer}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconButton} onPress={handleGoBack}>
            <MaterialIcons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <View style={styles.titleContainer}>
            <Text style={styles.title}>Scan Barcode</Text>
            {scanCount > 0 && (
              <View style={styles.scanBadge}>
                <Text style={styles.scanBadgeText}>{scanCount} added</Text>
              </View>
            )}
          </View>
          <TouchableOpacity
            style={[styles.iconButton, flashEnabled && styles.iconButtonActive]}
            onPress={() => setFlashEnabled(!flashEnabled)}
          >
            <MaterialIcons
              name={flashEnabled ? 'flash-on' : 'flash-off'}
              size={24}
              color={flashEnabled ? theme.colors.warning : theme.colors.text}
            />
          </TouchableOpacity>
        </View>

        {/* Center Scan Area */}
        <View style={styles.centerArea}>
          <View style={styles.scanArea}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
            {!scanned && !isLoading && <View style={styles.scanLine} />}
            {isLoading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
              </View>
            )}
          </View>
          <Text style={styles.scanHint}>Position barcode within the frame</Text>
        </View>

        {/* Bottom Bar */}
        <View style={styles.bottomBar}>
          <View style={styles.infoCard}>
            <MaterialIcons name="info" size={20} color={theme.colors.primary} />
            <Text style={styles.infoText}>
              Product name auto-fills if found.{'\n'}
              <Text style={styles.infoHighlight}>Enter price from store tag.</Text>
            </Text>
          </View>

          {isLoading ? (
            <View style={styles.statusContainer}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={styles.statusText}>Looking up product...</Text>
            </View>
          ) : scanned ? (
            <TouchableOpacity
              style={styles.scanAgainButton}
              onPress={() => {
                setScanned(false);
                lastScannedRef.current = null;
              }}
            >
              <MaterialIcons name="refresh" size={20} color={theme.colors.text} />
              <Text style={styles.scanAgainText}>Scan Another</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.readyContainer}>
              <View style={styles.readyDot} />
              <Text style={styles.readyText}>Ready to scan</Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.manualButton}
            onPress={() => {
              setScannedBarcode(null);
              setScannedName('');
              setModalVisible(true);
            }}
          >
            <MaterialIcons name="edit" size={18} color={theme.colors.primary} />
            <Text style={styles.manualButtonText}>Enter Manually</Text>
          </TouchableOpacity>
        </View>
      </View>

      <AddItemModal
        visible={modalVisible}
        listId={parsedListId}
        scannedBarcode={scannedBarcode}
        scannedName={scannedName}
        onClose={handleModalClose}
        onSuccess={handleSuccess}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  camera: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  permissionIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  permissionText: {
    fontSize: 16,
    color: theme.colors.textMuted,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
  permissionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.borderRadius.full,
    marginBottom: theme.spacing.md,
  },
  permissionButtonText: {
    marginLeft: theme.spacing.sm,
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  backButton: {
    padding: theme.spacing.md,
  },
  backButtonText: {
    fontSize: 16,
    color: theme.colors.textMuted,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconButtonActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
  },
  scanBadge: {
    marginLeft: theme.spacing.sm,
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.full,
  },
  scanBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.text,
  },
  centerArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanArea: {
    width: SCAN_AREA_SIZE,
    height: SCAN_AREA_SIZE * 0.55,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: theme.borderRadius.lg,
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: theme.colors.primary,
  },
  topLeft: {
    top: -2,
    left: -2,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 12,
  },
  topRight: {
    top: -2,
    right: -2,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 12,
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 12,
  },
  bottomRight: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 12,
  },
  scanLine: {
    position: 'absolute',
    top: '50%',
    left: 16,
    right: 16,
    height: 2,
    backgroundColor: theme.colors.primary,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanHint: {
    marginTop: theme.spacing.md,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  bottomBar: {
    backgroundColor: theme.colors.surface,
    paddingTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 40,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  infoText: {
    flex: 1,
    marginLeft: theme.spacing.sm,
    fontSize: 13,
    color: theme.colors.textMuted,
    lineHeight: 18,
  },
  infoHighlight: {
    color: theme.colors.secondary,
    fontWeight: '500',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
  },
  statusText: {
    marginLeft: theme.spacing.sm,
    fontSize: 16,
    color: theme.colors.text,
  },
  readyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
  },
  readyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.secondary,
    marginRight: theme.spacing.sm,
  },
  readyText: {
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  scanAgainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
  },
  scanAgainText: {
    marginLeft: theme.spacing.xs,
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  manualButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  manualButtonText: {
    marginLeft: theme.spacing.xs,
    fontSize: 15,
    color: theme.colors.primary,
    fontWeight: '500',
  },
});
