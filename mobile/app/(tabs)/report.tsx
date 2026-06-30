import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Image, Alert, ProgressBarAndroid, ProgressViewIOS, Platform } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { useOfflineStore } from '../../store/useOfflineStore';
import { reportsService, geoService } from '../../services/api';

export default function MobileReportScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { isOnline, addReportToQueue } = useOfflineStore();

  // Basic fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);

  // GPS & Reverse Geocoded Address
  const [gps, setGps] = useState<{ latitude: number; longitude: number; accuracy: number | null } | null>(null);
  const [addressDetails, setAddressDetails] = useState<{
    city: string;
    region: string;
    locality: string;
    state: string;
    country: string;
    formattedAddress: string;
  } | null>(null);

  // Dynamic selector lists
  const [cities, setCities] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [selectedCityId, setSelectedCityId] = useState('');
  const [selectedRegionId, setSelectedRegionId] = useState('');

  // UI state
  const [isLocating, setIsLocating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [aiPrediction, setAiPrediction] = useState<any | null>(null);

  useEffect(() => {
    // Initial cities & regions loading for selector dropdown match
    geoService.getCities().then(setCities).catch(err => console.error(err));
    geoService.getRegions().then(setRegions).catch(err => console.error(err));

    // Request GPS feeds
    obtainGPSLocation();
  }, []);

  const obtainGPSLocation = async () => {
    setIsLocating(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location Permission Denied', 'Please enable location services in your system settings to support auto-tagged civic reports.');
        setIsLocating(false);
        return;
      }

      let pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setGps({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      });

      // Reverse geocode the location
      let geo = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });

      if (geo.length > 0) {
        const first = geo[0];
        const city = first.city || first.subregion || 'San Francisco';
        const region = first.district || first.subregion || 'Ward 2';
        const locality = first.street || first.name || 'Unknown Locality';
        const state = first.region || 'CA';
        const country = first.country || 'USA';

        setAddressDetails({
          city,
          region,
          locality,
          state,
          country,
          formattedAddress: `${locality}, ${city}, ${state} ${first.postalCode || ''}`.trim(),
        });

        // Automatically map to backend city and region models
        mapGeocodeToModels(city, region);
      }
    } catch (err) {
      console.error('Error fetching GPS details', err);
    } finally {
      setIsLocating(false);
    }
  };

  const mapGeocodeToModels = (cityName: string, regionName: string) => {
    if (cities.length > 0) {
      const matchCity = cities.find(c => c.name.toLowerCase().includes(cityName.toLowerCase()));
      if (matchCity) {
        setSelectedCityId(matchCity.id);
        const matchedRegion = regions.find(r => r.cityId === matchCity.id && r.name.toLowerCase().includes(regionName.toLowerCase()));
        if (matchedRegion) {
          setSelectedRegionId(matchedRegion.id);
        } else {
          // Fallback first region in city
          const cityRegions = regions.filter(r => r.cityId === matchCity.id);
          if (cityRegions.length > 0) setSelectedRegionId(cityRegions[0].id);
        }
      }
    }
  };

  const handleCaptureImage = async (source: 'camera' | 'library') => {
    try {
      const permissionResult = source === 'camera' 
        ? await ImagePicker.requestCameraPermissionsAsync() 
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permissionResult.status !== 'granted') {
        Alert.alert('Permission required', `The application needs access to your ${source} to snap civic photos.`);
        return;
      }

      const pickerResult = source === 'camera'
        ? await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            quality: 0.6, // Automatic compression
            aspect: [4, 3],
          })
        : await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            quality: 0.6, // Automatic compression
            aspect: [4, 3],
          });

      if (!pickerResult.canceled) {
        setImageUri(pickerResult.assets[0].uri);
        // Analyze with simulated visual engine or flag for upload
      }
    } catch (err) {
      console.error('Image picking failed', err);
    }
  };

  const handleSubmitReport = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Required Fields', 'Please supply a report title and description.');
      return;
    }

    if (!gps) {
      Alert.alert('No GPS details', 'Acquiring GPS is mandatory to drop pins. Retrying location lock.');
      obtainGPSLocation();
      return;
    }

    const payload = {
      title,
      description,
      latitude: gps.latitude,
      longitude: gps.longitude,
      address: addressDetails?.formattedAddress || 'Tagged GPS Coordinates',
      cityId: selectedCityId || cities[0]?.id || 'sf_city',
      regionId: selectedRegionId || regions[0]?.id || 'sf_ward_1',
      imageUri: imageUri || undefined,
    };

    if (!isOnline) {
      // Offline mode caching
      addReportToQueue(payload);
      Alert.alert('Offline Mode Activated', 'Your report has been stored locally on this device. It will automatically synchronize as soon as cellular or Wi-Fi connectivity is restored.', [
        { text: 'Great', onPress: () => router.replace('/(tabs)') }
      ]);
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);

    try {
      const res = await reportsService.createReport(payload, (prog) => {
        setUploadProgress(prog / 100);
      });

      if (res.duplicateWarning) {
        Alert.alert(
          '⚠️ Proximity Match Detected',
          `AI warns this is a duplicate of an unresolved report nearby: "${res.existingReport.title}". Join and upvote existing report instead?`,
          [
            { text: 'Join existing', onPress: () => handleJoinExisting(res.existingReport.id) },
            { 
              text: 'Submit anyway', 
              onPress: async () => {
                setIsSubmitting(true);
                const forcedRes = await reportsService.createReport({ ...payload, forceSubmit: true });
                setAiPrediction(forcedRes.report);
                Alert.alert('Success', 'Your report has been successfully analyzed and dispatched!');
                router.replace('/(tabs)');
              } 
            }
          ]
        );
        return;
      }

      setAiPrediction(res.report);
      Alert.alert('Report Filed', 'Your report was successfully submitted. AI has categorized and dispatched this issue.', [
        { text: 'OK', onPress: () => router.replace('/(tabs)') }
      ]);
    } catch (err: any) {
      Alert.alert('Submission Error', err.message || 'Failed to submit report. Please check connection.');
    } finally {
      setIsSubmitting(false);
      setUploadProgress(0);
    }
  };

  const handleJoinExisting = async (id: string) => {
    setIsSubmitting(true);
    try {
      await reportsService.verifyReport(id, 'upvote');
      Alert.alert('Joined Report', 'Successfully joined and upvoted the existing unresolved issue to boost priority scores.');
      router.replace('/(tabs)');
    } catch (err) {
      Alert.alert('Error', 'Failed to join existing report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <Text style={styles.screenTitle}>Report Issue</Text>
      <Text style={styles.screenSubtitle}>GPS-mapped civic dispatch powered by Gemini multi-agents</Text>

      {/* GPS Location Tracker */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardSectionHeader}>📍 Automatic GPS Address</Text>
          <TouchableOpacity onPress={obtainGPSLocation}>
            <Text style={styles.reloadGpsText}>{isLocating ? 'Locking...' : 'Reload GPS'}</Text>
          </TouchableOpacity>
        </View>

        {isLocating ? (
          <ActivityIndicator size="small" color="#059669" style={{ marginVertical: 10 }} />
        ) : gps ? (
          <View style={styles.gpsGrid}>
            <View style={styles.gpsCol}>
              <Text style={styles.gpsMetaLabel}>Latitude / Longitude</Text>
              <Text style={styles.gpsMetaVal}>{gps.latitude.toFixed(5)}, {gps.longitude.toFixed(5)}</Text>
            </View>
            <View style={styles.gpsCol}>
              <Text style={styles.gpsMetaLabel}>Lock Accuracy</Text>
              <Text style={styles.gpsMetaVal}>±{gps.accuracy ? gps.accuracy.toFixed(1) : '10'} meters</Text>
            </View>

            {addressDetails && (
              <View style={[styles.gpsCol, { width: '100%', marginTop: 8 }]}>
                <Text style={styles.gpsMetaLabel}>Geocoded Address</Text>
                <Text style={styles.gpsMetaValAddress}>{addressDetails.formattedAddress}</Text>
                <Text style={styles.gpsMetaLabelRegion}>
                  Ward: {addressDetails.region} • City: {addressDetails.city} • State: {addressDetails.state}
                </Text>
              </View>
            )}
          </View>
        ) : (
          <Text style={styles.errorText}>No GPS fix obtained. Please check location permissions.</Text>
        )}
      </View>

      {/* Image Snap Card */}
      <View style={styles.card}>
        <Text style={styles.cardSectionHeader}>📸 Attach Incident Photo</Text>
        <Text style={styles.fieldGuide}>Snape a picture of pothole, sanitation heap, or broken light to trigger AI vision validation.</Text>

        {imageUri ? (
          <View style={styles.imageWrapper}>
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
            <TouchableOpacity style={styles.removeImageBtn} onPress={() => setImageUri(null)}>
              <Text style={styles.removeImageBtnText}>Remove Photo</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.photoActionsRow}>
            <TouchableOpacity style={styles.photoBtn} onPress={() => handleCaptureImage('camera')}>
              <Text style={styles.photoBtnIcon}>📷</Text>
              <Text style={styles.photoBtnText}>Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.photoBtn} onPress={() => handleCaptureImage('library')}>
              <Text style={styles.photoBtnIcon}>🖼️</Text>
              <Text style={styles.photoBtnText}>Gallery</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Form Input fields */}
      <View style={styles.card}>
        <Text style={styles.cardSectionHeader}>📝 Issue Particulars</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Burst water pipeline flooding curb"
            value={title}
            onChangeText={setTitle}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Detailed Description</Text>
          <TextInput
            style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
            placeholder="Include landmarks, immediate danger risk to cars or seniors, duration..."
            multiline
            numberOfLines={4}
            value={description}
            onChangeText={setDescription}
          />
        </View>
      </View>

      {/* Upload Progress Bar */}
      {isSubmitting && uploadProgress > 0 && (
        <View style={styles.progressCard}>
          <Text style={styles.progressLabel}>Uploading assets... {Math.round(uploadProgress * 100)}%</Text>
          {Platform.OS === 'ios' ? (
            <ProgressViewIOS progress={uploadProgress} progressTintColor="#059669" />
          ) : (
            <ProgressBarAndroid styleClass="Horizontal" color="#059669" progress={uploadProgress} indeterminate={false} />
          )}
        </View>
      )}

      {/* Submit Button */}
      <TouchableOpacity 
        style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]} 
        onPress={handleSubmitReport}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitBtnText}>{isOnline ? 'Submit to AI Dispatch' : 'Queue Report Offline'}</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
  },
  screenSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 20,
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardSectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  reloadGpsText: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '700',
  },
  gpsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gpsCol: {
    width: '46%',
  },
  gpsMetaLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  gpsMetaVal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1f2937',
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  gpsMetaValAddress: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1f2937',
    marginTop: 2,
  },
  gpsMetaLabelRegion: {
    fontSize: 11,
    color: '#475569',
    marginTop: 4,
    fontWeight: '500',
  },
  fieldGuide: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 12,
    lineHeight: 14,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  photoBtn: {
    flex: 1,
    height: 64,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  photoBtnIcon: {
    fontSize: 18,
  },
  photoBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    marginTop: 4,
  },
  imageWrapper: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  removeImageBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  removeImageBtnText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  inputContainer: {
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0f172a',
  },
  progressCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  submitBtn: {
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnDisabled: {
    backgroundColor: '#a7f3d0',
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 12,
    color: '#ef4444',
    textAlign: 'center',
  },
});
