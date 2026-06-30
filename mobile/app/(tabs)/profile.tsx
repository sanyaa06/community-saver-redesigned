import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, FlatList, Dimensions } from 'react-native';
import { useAuthStore } from '../../store/useAuthStore';
import { reportsService } from '../../services/api';

export default function ProfileScreen() {
  const { user } = useAuthStore();
  const [reports, setReports] = useState<any[]>([]);
  const [activeCity, setActiveCity] = useState('San Francisco'); // Super admin toggle

  // Dummy stats for gamified dashboard
  const userPoints = 480;
  const leaderboardPos = 14;
  const badges = [
    { id: '1', title: 'Pothole Patrol', emoji: '🕳️', desc: 'Reported 3+ road repairs' },
    { id: '2', title: 'Streetlamp Sentry', emoji: '💡', desc: 'Identified electrical failures' },
    { id: '3', title: 'Eco Guardian', emoji: '🌱', desc: 'Helped clear illegal waste dumps' }
  ];

  useEffect(() => {
    reportsService.getReports().then(setReports).catch(err => console.error(err));
  }, []);

  const citizenReports = reports.filter(r => r.userId === user?.id || !r.userId); // Show mock matching
  const resolvedCount = reports.filter(r => r.status === 'RESOLVED').length;
  const pendingCount = reports.filter(r => r.status === 'REPORTED').length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.profileHeader}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{user?.name?.slice(0, 2).toUpperCase() || 'CS'}</Text>
        </View>
        <Text style={styles.userName}>{user?.name || 'Citizen Reporter'}</Text>
        <View style={styles.roleBadgeContainer}>
          <Text style={styles.roleBadgeText}>{user?.role?.replace('_', ' ')}</Text>
        </View>
      </View>

      {/* RENDER CITIZEN GAMIFIED DASHBOARD */}
      {user?.role === 'CITIZEN' && (
        <View style={styles.section}>
          {/* Gamified stats row */}
          <View style={styles.gridRow}>
            <View style={styles.gridCol}>
              <Text style={styles.gridNum}>{userPoints}</Text>
              <Text style={styles.gridLabel}>Reputation Points</Text>
            </View>
            <View style={styles.gridCol}>
              <Text style={styles.gridNum}>#{leaderboardPos}</Text>
              <Text style={styles.gridLabel}>City Leaderboard</Text>
            </View>
            <View style={styles.gridCol}>
              <Text style={styles.gridNum}>{citizenReports.length}</Text>
              <Text style={styles.gridLabel}>My Reports Filed</Text>
            </View>
          </View>

          {/* Badges Carousel */}
          <Text style={styles.sectionHeader}>Earned Civic Badges</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.badgeScroll}>
            {badges.map(b => (
              <View key={b.id} style={styles.badgeCard}>
                <Text style={styles.badgeEmoji}>{b.emoji}</Text>
                <Text style={styles.badgeTitle}>{b.title}</Text>
                <Text style={styles.badgeDesc}>{b.desc}</Text>
              </View>
            ))}
          </ScrollView>

          {/* Leaderboard sample */}
          <Text style={styles.sectionHeader}>Top Community Contributors</Text>
          <View style={styles.listCard}>
            <View style={styles.leaderboardItem}>
              <Text style={styles.leaderboardRank}>🥇 1</Text>
              <Text style={styles.leaderboardName}>Elena Rostova</Text>
              <Text style={styles.leaderboardPoints}>1,420 pts</Text>
            </View>
            <View style={styles.leaderboardItem}>
              <Text style={styles.leaderboardRank}>🥈 2</Text>
              <Text style={styles.leaderboardName}>Marcus Vance</Text>
              <Text style={styles.leaderboardPoints}>1,150 pts</Text>
            </View>
            <View style={styles.leaderboardItem}>
              <Text style={styles.leaderboardRank}>🥉 3</Text>
              <Text style={styles.leaderboardName}>Sanya S.</Text>
              <Text style={styles.leaderboardPoints}>980 pts</Text>
            </View>
          </View>
        </View>
      )}

      {/* RENDER REGION ADMIN DASHBOARD */}
      {user?.role === 'REGION_ADMIN' && (
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Regional Ward Analytics</Text>
          <View style={styles.gridRow}>
            <View style={[styles.gridCol, { backgroundColor: '#fee2e2' }]}>
              <Text style={[styles.gridNum, { color: '#ef4444' }]}>{pendingCount}</Text>
              <Text style={styles.gridLabel}>Pending Tickets</Text>
            </View>
            <View style={[styles.gridCol, { backgroundColor: '#d1fae5' }]}>
              <Text style={[styles.gridNum, { color: '#10b981' }]}>{resolvedCount}</Text>
              <Text style={styles.gridLabel}>Resolved Tickets</Text>
            </View>
            <View style={[styles.gridCol, { backgroundColor: '#e0f2fe' }]}>
              <Text style={[styles.gridNum, { color: '#0369a1' }]}>4.2 hrs</Text>
              <Text style={styles.gridLabel}>Avg Resolution SLA</Text>
            </View>
          </View>

          {/* SLA Warning Banner */}
          <View style={styles.slaWarningCard}>
            <Text style={styles.slaWarningTitle}>⚠️ Action Required: SLA Breaches (3)</Text>
            <Text style={styles.slaWarningText}>3 pothole tickets are exceeding the standard 24-hour repair cycle in Ward 4. Auto-escalated to field team.</Text>
          </View>

          {/* Department Breakdown */}
          <Text style={styles.sectionHeader}>Department Performance</Text>
          <View style={styles.listCard}>
            <View style={styles.metricRow}>
              <Text style={styles.metricName}>Public Water & Utilities</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressBar, { width: '85%', backgroundColor: '#10b981' }]} />
              </View>
              <Text style={styles.metricPct}>85% SLA</Text>
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricName}>Street Repair & Maintenance</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressBar, { width: '62%', backgroundColor: '#f59e0b' }]} />
              </View>
              <Text style={styles.metricPct}>62% SLA</Text>
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricName}>Electrical Services</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressBar, { width: '91%', backgroundColor: '#10b981' }]} />
              </View>
              <Text style={styles.metricPct}>91% SLA</Text>
            </View>
          </View>
        </View>
      )}

      {/* RENDER SUPER ADMIN DASHBOARD */}
      {user?.role === 'SUPER_ADMIN' && (
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Cross-City Municipal Switcher</Text>
          <View style={styles.tabSelector}>
            {['San Francisco', 'Oakland', 'San Jose'].map(c => (
              <TouchableOpacity
                key={c}
                style={[styles.tabSelectorBtn, activeCity === c && styles.tabSelectorBtnActive]}
                onPress={() => setActiveCity(c)}
              >
                <Text style={[styles.tabSelectorText, activeCity === c && styles.tabSelectorTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionHeader}>{activeCity} Workload Overview</Text>
          <View style={styles.gridRow}>
            <View style={styles.gridCol}>
              <Text style={styles.gridNum}>{reports.length + (activeCity === 'Oakland' ? 14 : activeCity === 'San Jose' ? -8 : 0)}</Text>
              <Text style={styles.gridLabel}>Total Active Tickets</Text>
            </View>
            <View style={styles.gridCol}>
              <Text style={styles.gridNum}>88.4%</Text>
              <Text style={styles.gridLabel}>Overall SLA Compliance</Text>
            </View>
            <View style={styles.gridCol}>
              <Text style={styles.gridNum}>320</Text>
              <Text style={styles.gridLabel}>Participating Citizens</Text>
            </View>
          </View>

          {/* Heatmap predictions preview */}
          <Text style={styles.sectionHeader}>AI Predictive Analysis</Text>
          <View style={styles.predictiveCard}>
            <Text style={styles.predictiveTitle}>🔮 Heavy Rainfall Impact Forecast</Text>
            <Text style={styles.predictiveText}>
              Storm expected Tuesday. AI predicts 40% increase in water utility alerts near Division 5 drainages. Pre-allocating 2 emergency water maintenance crews.
            </Text>
          </View>
        </View>
      )}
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
  profileHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#059669',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '800',
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
  },
  roleBadgeContainer: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#10b981',
    paddingVertical: 3,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 6,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
    textTransform: 'uppercase',
  },
  section: {
    marginTop: 10,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: '#475569',
    marginTop: 20,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  gridCol: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  gridNum: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  gridLabel: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '600',
  },
  badgeScroll: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  badgeCard: {
    width: 140,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginRight: 10,
  },
  badgeEmoji: {
    fontSize: 28,
    marginBottom: 6,
  },
  badgeTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
  },
  badgeDesc: {
    fontSize: 9,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 12,
  },
  listCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  leaderboardItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  leaderboardRank: {
    fontSize: 12,
    fontWeight: '700',
    width: 32,
    color: '#475569',
  },
  leaderboardName: {
    fontSize: 13,
    color: '#1f2937',
    flex: 1,
    fontWeight: '500',
  },
  leaderboardPoints: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '700',
  },
  slaWarningCard: {
    backgroundColor: '#fef2f2',
    borderColor: '#fee2e2',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  slaWarningTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#991b1b',
  },
  slaWarningText: {
    fontSize: 11,
    color: '#b91c1c',
    marginTop: 4,
    lineHeight: 14,
  },
  metricRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  metricName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 6,
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#e2e8f0',
    borderRadius: 3,
    position: 'relative',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  metricPct: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '700',
    textAlign: 'right',
    marginTop: 4,
  },
  tabSelector: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 3,
    marginBottom: 16,
  },
  tabSelectorBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabSelectorBtnActive: {
    backgroundColor: '#ffffff',
  },
  tabSelectorText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  tabSelectorTextActive: {
    color: '#059669',
  },
  predictiveCard: {
    backgroundColor: '#f5f3ff',
    borderColor: '#ddd6fe',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  predictiveTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#5b21b6',
  },
  predictiveText: {
    fontSize: 11,
    color: '#6d28d9',
    marginTop: 4,
    lineHeight: 14,
  },
});
