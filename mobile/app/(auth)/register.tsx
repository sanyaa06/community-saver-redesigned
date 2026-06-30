import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { geoService } from '../../services/api';

export default function RegisterScreen() {
  const router = useRouter();
  const { register, error: authError } = useAuthStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'CITIZEN' | 'REGION_ADMIN' | 'OFFICER' | 'FIELD_WORKER' | 'SUPER_ADMIN'>('CITIZEN');

  // Geo states
  const [cities, setCities] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [selectedCityId, setSelectedCityId] = useState('');
  const [selectedRegionId, setSelectedRegionId] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load geo configuration
  useEffect(() => {
    geoService.getCities()
      .then(res => {
        setCities(res);
        if (res.length > 0) setSelectedCityId(res[0].id);
      })
      .catch(err => console.error('Error fetching cities', err));

    geoService.getRegions()
      .then(res => setRegions(res))
      .catch(err => console.error('Error fetching regions', err));
  }, []);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in all basic fields.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await register(name, email, password, role, selectedCityId, selectedRegionId);
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.brandTitle}>Create Account</Text>
          <Text style={styles.subtitle}>Join your neighbors in improving civic life</Text>
        </View>

        <View style={styles.formCard}>
          {error && <Text style={styles.errorText}>{error}</Text>}
          {authError && !error && <Text style={styles.errorText}>{authError}</Text>}

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="John Doe"
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder="name@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Register As</Text>
            <View style={styles.rolePickerRow}>
              {(['CITIZEN', 'REGION_ADMIN', 'OFFICER'] as const).map(r => (
                <TouchableOpacity
                  key={r}
                  style={[styles.roleButton, role === r && styles.roleButtonActive]}
                  onPress={() => setRole(r)}
                >
                  <Text style={[styles.roleButtonText, role === r && styles.roleButtonTextActive]}>
                    {r === 'CITIZEN' ? 'Citizen' : r === 'REGION_ADMIN' ? 'Admin' : 'Officer'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* City Selection */}
          {cities.length > 0 && (
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Select Local City</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.geoRow}>
                {cities.map(c => (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.geoButton, selectedCityId === c.id && styles.geoButtonActive]}
                    onPress={() => setSelectedCityId(c.id)}
                  >
                    <Text style={[styles.geoButtonText, selectedCityId === c.id && styles.geoButtonTextActive]}>
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Region / Ward Selection */}
          {selectedCityId && (
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Select Ward / Region</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.geoRow}>
                {regions
                  .filter(r => r.cityId === selectedCityId)
                  .map(r => (
                    <TouchableOpacity
                      key={r.id}
                      style={[styles.geoButton, selectedRegionId === r.id && styles.geoButtonActive]}
                      onPress={() => setSelectedRegionId(r.id)}
                    >
                      <Text style={[styles.geoButtonText, selectedRegionId === r.id && styles.geoButtonTextActive]}>
                        {r.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </ScrollView>
            </View>
          )}

          <TouchableOpacity 
            style={[styles.button, isSubmitting && styles.disabledButton]} 
            onPress={handleRegister}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Create Account</Text>
            )}
          </TouchableOpacity>

          <View style={styles.signupPrompt}>
            <Text style={styles.signupText}>Already registered? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.signupLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 40,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 6,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 3,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
  },
  rolePickerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  roleButtonActive: {
    backgroundColor: '#ecfdf5',
    borderColor: '#10b981',
  },
  roleButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
  },
  roleButtonTextActive: {
    color: '#047857',
    fontWeight: '600',
  },
  geoRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  geoButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginRight: 8,
  },
  geoButtonActive: {
    backgroundColor: '#ecfdf5',
    borderColor: '#10b981',
  },
  geoButtonText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  geoButtonTextActive: {
    color: '#047857',
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#059669',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  disabledButton: {
    backgroundColor: '#a7f3d0',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 16,
    backgroundColor: '#fef2f2',
    padding: 10,
    borderRadius: 8,
  },
  signupPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  signupText: {
    color: '#64748b',
    fontSize: 14,
  },
  signupLink: {
    color: '#059669',
    fontSize: 14,
    fontWeight: '600',
  },
});
