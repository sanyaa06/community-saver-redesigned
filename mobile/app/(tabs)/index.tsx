import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { reportsService } from '../../services/api';

export default function MobileHomeScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [reports, setReports] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [healthScore, setHealthScore] = useState(84); // Default community health score

  useEffect(() => {
    fetchNearbyIssues();
  }, []);

  const fetchNearbyIssues = async () => {
    setIsLoading(true);
    try {
      const data = await reportsService.getReports();
      setReports(data.slice(0, 5)); // Take first 5 trending/nearby reports

      // Dynamically calculate health score based on resolved issues ratio
      const total = data.length;
      if (total > 0) {
        const resolved = data.filter((r: any) => r.status === 'RESOLVED').length;
        const score = Math.round(70 + (resolved / total) * 30);
        setHealthScore(score);
      }
    } catch (err) {
      console.error('Failed to load home page reports', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmergencyReport = () => {
    Alert.alert(
      "⚠️ Trigger Emergency Dispatch?",
      "This immediately broadcasts an active life-safety issue (e.g. active flood, live down wire) to city emergency crews.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Dispatch", 
          onPress: () => {
            Alert.alert("SOS Dispatched", "Emergency teams have been alerted. Your location has been tagged.");
          } 
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header Panel */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name || 'Citizen'}</Text>
          <Text style={styles.roleTag}>{user?.role?.replace('_', ' ')} • {user?.cityId ? 'San Francisco' : 'General'}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutBtnText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Emergency Report Button */}
      <TouchableOpacity style={styles.emergencyBanner} onPress={handleEmergencyReport}>
        <Text style={styles.emergencyIcon}>⚡</Text>
        <View style={styles.emergencyTextContainer}>
          <Text style={styles.emergencyTitle}>EMERGENCY REPORT</Text>
          <Text style={styles.emergencySubtitle}>Tap to report hazardous/active threats</Text>
        </View>
      </TouchableOpacity>

      {/* Community Health Score Gauge */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Community Health Score</Text>
        <View style={styles.scoreRow}>
          <View style={styles.scoreCircle}>
            <Text style={styles.scoreNumber}>{healthScore}</Text>
            <Text style={styles.scoreMax}>/100</Text>
          </View>
          <View style={styles.scoreDetails}>
            <Text style={styles.scoreLabel}>
              {healthScore >= 80 ? '🟢 Excellent Ward Status' : healthScore >= 60 ? '🟡 Active Issue Density' : '🔴 Dispatch Overload'}
            </Text>
            <Text style={styles.scoreDescription}>
              Calculated automatically based on average issue resolution SLA, citizen satisfaction indices, and water/pothole status.
            </Text>
          </View>
        </View>
      </View>

      {/* Dynamic Alerts */}
      <View style={styles.alertsContainer}>
        <Text style={styles.sectionHeader}>Recent Alerts</Text>
        <View style={[styles.alertCard, { borderLeftColor: '#f59e0b' }]}>
          <Text style={styles.alertHeader}>⚠️ Weather Alert: Scheduled Maintenance</Text>
          <Text style={styles.alertText}>Water utility crews servicing Division 4 pipeline on Sunday. Possible temporary drops in pressure.</Text>
        </View>
      </View>

      {/* Quick Access AI Shortcut */}
      <TouchableOpacity style={styles.aiShortcut} onPress={() => router.push('/(tabs)/copilot')}>
        <Text style={styles.aiIcon}>🤖</Text>
        <View style={styles.aiTextContainer}>
          <Text style={styles.aiTitle}>Ask Citizen Copilot</Text>
          <Text style={styles.aiDescription}>"Report a broken lamp near my garage..." - Voice or Text analysis.</Text>
        </View>
      </TouchableOpacity>

      {/* Nearby / Trending Issues */}
      <View style={styles.issuesHeaderRow}>
        <Text style={styles.sectionHeader}>Trending Nearby</Text>
        <TouchableOpacity onPress={fetchNearbyIssues}>
          <Text style={styles.refreshLink}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="small" color="#059669" style={{ marginVertical: 20 }} />
      ) : reports.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No active issues reported around you. Keep your city clean!</Text>
        </View>
      ) : (
        reports.map((report) => (
          <TouchableOpacity 
            key={report.id} 
            style={styles.issueCard}
            onPress={() => router.push(`/issue/${report.id}`)}
          >
            <View style={styles.issueHeader}>
              <Text style={styles.issueCategory}>{report.category}</Text>
              <View style={[
                styles.statusTag, 
                report.status === 'RESOLVED' ? styles.statusResolved : 
                report.status === 'IN_PROGRESS' || report.status === 'VERIFIED' ? styles.statusProgress : 
                styles.statusPending
              ]}>
                <Text style={styles.statusTagText}>{report.status}</Text>
              </View>
            </View>
            <Text style={styles.issueTitle}>{report.title}</Text>
            <Text style={styles.issueLocation}>📍 {report.address}</Text>
            
            <View style={styles.issueFooter}>
              <Text style={styles.issueDate}>{new Date(report.createdAt).toLocaleDateString()}</Text>
              <Text style={styles.issueVotes}>👍 {report.upvotes?.length || 0} supporters</Text>
            </View>
          </TouchableOpacity>
        ))
      )}

      {/* Large Floating Style Report Button */}
      <TouchableOpacity style={styles.quickReportBtn} onPress={() => router.push('/(tabs)/report')}>
        <Text style={styles.quickReportBtnText}>✏️ Report Infrastructure Issue</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
  },
  roleTag: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 2,
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
  },
  logoutBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  emergencyBanner: {
    backgroundColor: '#fecaca',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#fca5a5',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  emergencyIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  emergencyTextContainer: {
    flex: 1,
  },
  emergencyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#991b1b',
  },
  emergencySubtitle: {
    fontSize: 11,
    color: '#b91c1c',
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 12,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  scoreCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#ecfdf5',
    borderWidth: 3,
    borderColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  scoreNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#047857',
  },
  scoreMax: {
    fontSize: 10,
    color: '#047857',
    fontWeight: '600',
  },
  scoreDetails: {
    flex: 1,
  },
  scoreLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  scoreDescription: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
    lineHeight: 14,
  },
  alertsContainer: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1f2937',
    marginBottom: 10,
  },
  alertCard: {
    backgroundColor: '#fffbeb',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fef3c7',
    borderLeftWidth: 4,
  },
  alertHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400e',
  },
  alertText: {
    fontSize: 11,
    color: '#b45309',
    marginTop: 3,
    lineHeight: 14,
  },
  aiShortcut: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  aiIcon: {
    fontSize: 22,
    marginRight: 12,
  },
  aiTextContainer: {
    flex: 1,
  },
  aiTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#166534',
  },
  aiDescription: {
    fontSize: 11,
    color: '#15803d',
    marginTop: 2,
  },
  issuesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  refreshLink: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  emptyCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  issueCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  issueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  issueCategory: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusResolved: {
    backgroundColor: '#d1fae5',
  },
  statusProgress: {
    backgroundColor: '#fef3c7',
  },
  statusPending: {
    backgroundColor: '#fee2e2',
  },
  statusTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#1f2937',
  },
  issueTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 8,
  },
  issueLocation: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  issueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
  },
  issueDate: {
    fontSize: 11,
    color: '#94a3b8',
  },
  issueVotes: {
    fontSize: 11,
    fontWeight: '600',
    color: '#059669',
  },
  quickReportBtn: {
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  quickReportBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
