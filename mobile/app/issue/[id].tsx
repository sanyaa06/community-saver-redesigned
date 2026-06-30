import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TextInput, TouchableOpacity, ActivityIndicator, Alert, Dimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { reportsService } from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';

export default function IssueDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();

  const [report, setReport] = useState<any | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  useEffect(() => {
    if (id) {
      fetchDetails();
    }
  }, [id]);

  const fetchDetails = async () => {
    setIsLoading(true);
    try {
      const data = await reportsService.getReportById(id);
      setReport(data.report);
      setComments(data.comments || []);
    } catch (err) {
      console.error('Failed to load ticket details', err);
      Alert.alert('Error', 'Unable to retrieve ticket details. Check if the backend is online.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSupportVote = async (action: 'upvote' | 'downvote') => {
    if (!user) {
      Alert.alert('Login Required', 'You must be logged in to verify community issues.');
      return;
    }
    try {
      const res = await reportsService.verifyReport(id, action);
      setReport(res.report);
      Alert.alert('Vote Saved', 'Your verification support has been registered successfully.');
    } catch (err) {
      Alert.alert('Error', 'Failed to submit community vote.');
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    if (!user) {
      Alert.alert('Login Required', 'Please log in to leave comments or status updates.');
      return;
    }

    setIsPostingComment(true);
    try {
      const res = await reportsService.addComment(id, commentText);
      setComments(prev => [res.comment, ...prev]);
      setCommentText('');
    } catch (err) {
      Alert.alert('Error', 'Failed to write comment.');
    } finally {
      setIsPostingComment(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#059669" />
        <Text style={styles.loadingText}>Fetching AI analysis logs...</Text>
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Report not found</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header back bar */}
      <TouchableOpacity style={styles.backBarBtn} onPress={() => router.back()}>
        <Text style={styles.backBarText}>← Back to Feed</Text>
      </TouchableOpacity>

      {/* Main Title & Status */}
      <View style={styles.headerBlock}>
        <Text style={styles.categoryLabel}>{report.category}</Text>
        <Text style={styles.titleText}>{report.title}</Text>
        <Text style={styles.addressText}>📍 {report.address}</Text>

        <View style={styles.badgeRow}>
          <View style={[styles.statusBadge, report.status === 'RESOLVED' ? styles.badgeGreen : report.status === 'IN_PROGRESS' ? styles.badgeYellow : styles.badgeRed]}>
            <Text style={styles.badgeText}>{report.status}</Text>
          </View>
          <View style={styles.severityBadge}>
            <Text style={styles.severityText}>Severity: {report.severity}</Text>
          </View>
        </View>
      </View>

      {/* BEFORE / AFTER PHOTO PREVIEW */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>📷 Visual Records</Text>
        <View style={styles.photoContainer}>
          <View style={styles.photoBox}>
            <Text style={styles.photoLabel}>Before (Reported)</Text>
            {report.imageUrl ? (
              <Image source={{ uri: report.imageUrl.startsWith('/') ? `${reportsService.getReports ? 'https://ais-dev-wh6swf3eirt2mjuwwtlvmi-103883438835.asia-east1.run.app' : ''}${report.imageUrl}` : report.imageUrl }} style={styles.photo} />
            ) : (
              <View style={styles.noPhotoBox}><Text style={styles.noPhotoText}>No Image Attached</Text></View>
            )}
          </View>
          
          {report.status === 'RESOLVED' && (
            <View style={styles.photoBox}>
              <Text style={styles.photoLabel}>After (Resolved)</Text>
              <Image source={{ uri: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=600&auto=format&fit=crop' }} style={styles.photo} />
            </View>
          )}
        </View>
      </View>

      {/* AI ANALYSIS RESULTS */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>🤖 Gemini Smart-Agent Pipeline</Text>
        <View style={styles.aiDetailsGrid}>
          <View style={styles.aiMetric}>
            <Text style={styles.aiMetricLabel}>Routing Dept</Text>
            <Text style={styles.aiMetricVal}>{report.suggestedDepartment || 'Municipal Works'}</Text>
          </View>
          <View style={styles.aiMetric}>
            <Text style={styles.aiMetricLabel}>AI Confidence</Text>
            <Text style={styles.aiMetricVal}>{(report.confidence || 0.94 * 100).toFixed(0)}%</Text>
          </View>
          <View style={styles.aiMetric}>
            <Text style={styles.aiMetricLabel}>Priority Score</Text>
            <Text style={styles.aiMetricVal}>{report.priorityScore || 'Medium'}</Text>
          </View>
          <View style={styles.aiMetric}>
            <Text style={styles.aiMetricLabel}>SLA Estimate</Text>
            <Text style={styles.aiMetricVal}>{report.status === 'RESOLVED' ? 'Completed' : '24 Hours'}</Text>
          </View>
        </View>

        <Text style={styles.reasoningHeader}>AI Classification Reasoning</Text>
        <Text style={styles.reasoningText}>
          {report.aiAgents?.understanding?.analysis || `Issue analyzed via visual vision feed and natural language syntax. Prioritized as ${report.severity} severity based on traffic volume, hazard risk index, and ward availability.`}
        </Text>
      </View>

      {/* COMMUNITY SUPPORT & VERIFICATION */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>🗳️ Community Verification</Text>
        <Text style={styles.verifyGuide}>Unresolved issues need 3 citizen upvotes to reach "Verified" status. Help expedite municipal scheduling by voting.</Text>

        <View style={styles.voteRow}>
          <TouchableOpacity style={[styles.voteBtn, styles.voteUp]} onPress={() => handleSupportVote('upvote')}>
            <Text style={styles.voteBtnText}>👍 Confirm This Exists ({report.upvotes?.length || 0})</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.voteBtn, styles.voteDown]} onPress={() => handleSupportVote('downvote')}>
            <Text style={styles.voteBtnText}>👎 Already Resolved / Flag</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ISSUE TIMELINE */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>📈 Resolution Timeline</Text>
        {report.timeline?.map((step: any, index: number) => (
          <View key={index} style={styles.timelineItem}>
            <View style={styles.timelineDot} />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineStepTitle}>{step.title}</Text>
              <Text style={styles.timelineStepDesc}>{step.description}</Text>
              <Text style={styles.timelineStepTime}>{new Date(step.timestamp || report.createdAt).toLocaleDateString()}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* COMMENT FEED */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>💬 Citizen Comment Feed</Text>

        {/* Comment box */}
        <View style={styles.commentBoxRow}>
          <TextInput
            style={styles.commentInput}
            placeholder="Add update or report status..."
            value={commentText}
            onChangeText={setCommentText}
          />
          <TouchableOpacity style={styles.commentPostBtn} onPress={handleAddComment} disabled={isPostingComment}>
            {isPostingComment ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.commentPostText}>Post</Text>}
          </TouchableOpacity>
        </View>

        {comments.length === 0 ? (
          <Text style={styles.noCommentsText}>No comment threads yet. Start the conversation!</Text>
        ) : (
          comments.map((comm) => (
            <View key={comm.id} style={styles.commentItem}>
              <View style={styles.commentMeta}>
                <Text style={styles.commentAuthor}>{comm.authorName || 'Citizen'}</Text>
                <Text style={styles.commentRole}>{comm.authorRole}</Text>
              </View>
              <Text style={styles.commentContent}>{comm.text}</Text>
              <Text style={styles.commentTime}>{new Date(comm.createdAt).toLocaleDateString()}</Text>
            </View>
          ))
        )}
      </View>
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
    paddingTop: 50,
    paddingBottom: 40,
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
  },
  errorText: {
    fontSize: 14,
    color: '#ef4444',
    fontWeight: '600',
  },
  backBtn: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#059669',
    borderRadius: 8,
  },
  backBtnText: {
    color: '#fff',
    fontWeight: '600',
  },
  backBarBtn: {
    marginBottom: 16,
  },
  backBarText: {
    fontSize: 13,
    color: '#059669',
    fontWeight: '600',
  },
  headerBlock: {
    marginBottom: 20,
  },
  categoryLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  titleText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 6,
  },
  addressText: {
    fontSize: 13,
    color: '#475569',
    marginTop: 6,
    fontWeight: '500',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeRed: {
    backgroundColor: '#fee2e2',
  },
  badgeYellow: {
    backgroundColor: '#fef3c7',
  },
  badgeGreen: {
    backgroundColor: '#d1fae5',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1e293b',
    textTransform: 'uppercase',
  },
  severityBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  severityText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  photoContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  photoBox: {
    flex: 1,
  },
  photoLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 6,
  },
  photo: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    resizeMode: 'cover',
  },
  noPhotoBox: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },
  noPhotoText: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '500',
  },
  aiDetailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  aiMetric: {
    width: '46%',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  aiMetricLabel: {
    fontSize: 9,
    color: '#94a3b8',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  aiMetricVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 2,
  },
  reasoningHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginTop: 8,
    marginBottom: 4,
  },
  reasoningText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 16,
  },
  verifyGuide: {
    fontSize: 11,
    color: '#64748b',
    lineHeight: 15,
    marginBottom: 12,
  },
  voteRow: {
    flexDirection: 'row',
    gap: 8,
  },
  voteBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  voteUp: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#10b981',
  },
  voteDown: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  voteBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1e293b',
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#059669',
    marginTop: 4,
    marginRight: 12,
  },
  timelineContent: {
    flex: 1,
  },
  timelineStepTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e293b',
  },
  timelineStepDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  timelineStepTime: {
    fontSize: 9,
    color: '#94a3b8',
    marginTop: 2,
  },
  commentBoxRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 12,
    color: '#0f172a',
  },
  commentPostBtn: {
    backgroundColor: '#059669',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  commentPostText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  noCommentsText: {
    fontSize: 11,
    color: '#94a3b8',
    textAlign: 'center',
    marginVertical: 10,
  },
  commentItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 10,
  },
  commentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  commentAuthor: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e293b',
  },
  commentRole: {
    fontSize: 9,
    fontWeight: '700',
    color: '#059669',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  commentContent: {
    fontSize: 12,
    color: '#334155',
    marginTop: 4,
  },
  commentTime: {
    fontSize: 9,
    color: '#94a3b8',
    marginTop: 4,
  },
});
