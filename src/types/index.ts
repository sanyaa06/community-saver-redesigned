export interface User {
  id: string;
  name: string;
  email: string;
  role: 'CITIZEN' | 'REGION_ADMIN' | 'OFFICER' | 'FIELD_WORKER' | 'SUPER_ADMIN' | 'STAFF' | 'ADMIN';
  cityId?: string;
  regionId?: string;
  departmentId?: string;
}

export interface City {
  id: string;
  name: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface Region {
  id: string;
  name: string;
  cityId: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
}

export interface Department {
  id: string;
  name: string;
  cityId: string;
  regionId: string;
}

export interface TimelineEvent {
  status: 'REPORTED' | 'VERIFIED' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'COMMUNITY_VERIFIED';
  title: string;
  description: string;
  timestamp: string;
  updatedBy: string;
}

export interface VisionAgentResult {
  issueType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  confidence: number;
  visibleDamage: string;
  estimatedArea: string;
  reasoning: string;
  recommendation: string;
}

export interface IssueUnderstandingAgentResult {
  summary: string;
  rootCause: string;
  infrastructureAffected: string;
  citizensAffected: string;
  potentialRisks: string;
  explanation: string;
}

export interface DuplicateDetectionAgentResult {
  duplicateProbability: number;
  masterIssue?: string;
  reasoning: string;
}

export interface PriorityAgentResult {
  priorityScore: number;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  reasoning: string;
}

export interface DepartmentRoutingAgentResult {
  department: string;
  ward: string;
  suggestedTeam: string;
  expectedSLA: string;
  reasoning: string;
}

export interface CommunityVerificationAgentResult {
  verifiedCount: number;
  rejectedCount: number;
  aiVerificationConfidence: number;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  reasoning: string;
}

export interface NotificationAgentResult {
  notificationsSent: {
    recipient: string;
    message: string;
    channel: string;
  }[];
}

export interface ResolutionVerificationAgentResult {
  resolved: boolean;
  confidence: number;
  remainingDamage: string;
  inspectionRecommended: boolean;
  reasoning: string;
}

export interface LearningAgentResult {
  insights: string[];
  recommendation: string;
}

export interface AIAgentState {
  vision?: VisionAgentResult;
  understanding?: IssueUnderstandingAgentResult;
  duplicate?: DuplicateDetectionAgentResult;
  priority?: PriorityAgentResult;
  routing?: DepartmentRoutingAgentResult;
  community?: CommunityVerificationAgentResult;
  notification?: NotificationAgentResult;
  resolution?: ResolutionVerificationAgentResult;
  learning?: LearningAgentResult;
}

export interface Report {
  id: string;
  title: string;
  description: string;
  category: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'REPORTED' | 'VERIFIED' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'COMMUNITY_VERIFIED';
  latitude: number;
  longitude: number;
  address: string;
  imageUrl?: string;
  voiceUrl?: string;
  suggestedDepartment: string;
  priorityScore: number;
  confidence: number;
  slaDeadline: string;
  slaBreachRisk: boolean;
  timeline: TimelineEvent[];
  upvotes: string[];
  downvotes: string[];
  createdAt: string;
  assignedWorker?: string;
  resolverPhotoUrl?: string;
  resolutionNote?: string;
  aiAgents?: AIAgentState;
  cityId?: string;
  regionId?: string;
  departmentId?: string;
}
