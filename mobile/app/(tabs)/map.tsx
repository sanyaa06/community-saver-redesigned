import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { reportsService } from '../../services/api';

export default function MapScreen() {
  const router = useRouter();
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        setIsLoading(false);
        return;
      }

      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc);

      // Fetch active reports to drop as pins
      try {
        const data = await reportsService.getReports();
        setReports(data);
      } catch (err) {
        console.error('Failed to load map markers', err);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const getMarkerColor = (status: string) => {
    switch (status) {
      case 'RESOLVED':
        return '#10b981'; // Green
      case 'IN_PROGRESS':
      case 'VERIFIED':
        return '#f59e0b'; // Yellow/Amber
      default:
        return '#ef4444'; // Red
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#059669" />
        <Text style={styles.loadingText}>Initializing Maps and GPS feeds...</Text>
      </View>
    );
  }

  // Fallback coords if GPS permission denied or mock environment is empty
  const defaultRegion = {
    latitude: location?.coords.latitude || 37.7749,
    longitude: location?.coords.longitude || -122.4194,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };

  return (
    <View style={styles.container}>
      {errorMsg && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>⚠️ {errorMsg}</Text>
        </View>
      )}

      <MapView 
        style={styles.map}
        initialRegion={defaultRegion}
        showsUserLocation={true}
        showsMyLocationButton={true}
      >
        {reports.map((report) => (
          <Marker
            key={report.id}
            coordinate={{
              latitude: report.latitude,
              longitude: report.longitude,
            }}
            pinColor={getMarkerColor(report.status)}
          >
            <Callout onPress={() => router.push(`/issue/${report.id}`)}>
              <View style={styles.calloutContainer}>
                <Text style={styles.calloutTitle}>{report.title}</Text>
                <Text style={styles.calloutCategory}>{report.category}</Text>
                <Text style={styles.calloutStatus}>{report.status}</Text>
                <Text style={styles.calloutTap}>Tap to view details</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      {/* Map Floating HUD */}
      <View style={styles.floatingHUD}>
        <Text style={styles.hudHeader}>Map Legend</Text>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
          <Text style={styles.legendLabel}>Pending ({reports.filter(r => r.status === 'REPORTED').length})</Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
          <Text style={styles.legendLabel}>In Progress ({reports.filter(r => r.status === 'IN_PROGRESS' || r.status === 'VERIFIED').length})</Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
          <Text style={styles.legendLabel}>Resolved ({reports.filter(r => r.status === 'RESOLVED').length})</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  map: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 20,
  },
  loadingText: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 12,
    fontWeight: '500',
  },
  errorBanner: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    padding: 12,
    borderRadius: 12,
    zIndex: 10,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  calloutContainer: {
    width: 180,
    padding: 6,
  },
  calloutTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  calloutCategory: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  calloutStatus: {
    fontSize: 9,
    fontWeight: '800',
    color: '#059669',
    marginTop: 2,
  },
  calloutTap: {
    fontSize: 9,
    color: '#3b82f6',
    fontWeight: '500',
    marginTop: 6,
    textDecorationLine: 'underline',
  },
  floatingHUD: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  hudHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 3,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  legendLabel: {
    fontSize: 11,
    color: '#1f2937',
    fontWeight: '500',
  },
});
