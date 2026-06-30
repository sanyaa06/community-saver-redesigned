import fs from 'fs';
import path from 'path';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

export interface CityDoc {
  id: string;
  name: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface RegionDoc {
  id: string;
  name: string;
  cityId: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
}

export interface DepartmentDoc {
  id: string;
  name: string;
  cityId: string;
  regionId: string;
}

export interface UserDoc {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'CITIZEN' | 'REGION_ADMIN' | 'OFFICER' | 'FIELD_WORKER' | 'SUPER_ADMIN' | 'STAFF' | 'ADMIN';
  cityId?: string;
  regionId?: string;
  departmentId?: string;
  createdAt: string;
}

export interface TimelineEvent {
  status: 'REPORTED' | 'VERIFIED' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'COMMUNITY_VERIFIED';
  title: string;
  description: string;
  timestamp: string;
  updatedBy: string;
}

export interface CommentDoc {
  id: string;
  reportId: string;
  userId: string;
  userName: string;
  userRole: string;
  text: string;
  createdAt: string;
  photoUrl?: string;
  isOfficial?: boolean;
}

export interface ResolutionVerificationDoc {
  isResolved: boolean;
  resolutionConfidence: number;
  remainingIssue: string;
  recommendation: string;
  verifiedAt: string;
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

export interface ReportDoc {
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
  slaDeadline: string; // ISO date string
  slaBreachRisk: boolean;
  timeline: TimelineEvent[];
  upvotes: string[]; // List of user IDs who upvoted
  downvotes: string[]; // List of user IDs who verified "not an issue" or flagged
  createdAt: string;
  assignedWorker?: string;
  resolverPhotoUrl?: string;
  resolutionNote?: string;
  resolutionVerification?: ResolutionVerificationDoc;
  aiAgents?: AIAgentState;
  
  // Region-based extensions
  cityId?: string;
  regionId?: string;
  departmentId?: string;
  userId?: string;
}

interface DatabaseSchema {
  users: UserDoc[];
  reports: ReportDoc[];
  comments: CommentDoc[];
  cities: CityDoc[];
  regions: RegionDoc[];
  departments: DepartmentDoc[];
}

class FileDatabase {
  private data: DatabaseSchema = { 
    users: [], 
    reports: [], 
    comments: [],
    cities: [],
    regions: [],
    departments: []
  };

  constructor() {
    this.init();
  }

  private init() {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        // Ensure collections are initialized if missing or empty
        let needsSave = false;
        if (!this.data.cities || this.data.cities.length === 0) {
          this.data.cities = [];
          needsSave = true;
        }
        if (!this.data.regions || this.data.regions.length === 0) {
          this.data.regions = [];
          needsSave = true;
        }
        if (!this.data.departments || this.data.departments.length === 0) {
          this.data.departments = [];
          needsSave = true;
        }
        if (needsSave) {
          this.seed();
        }
      } catch (err) {
        console.error('Failed to parse database, reinitializing.', err);
        this.data = { users: [], reports: [], comments: [], cities: [], regions: [], departments: [] };
        this.seed();
      }
    } else {
      this.seed();
    }
  }

  private save() {
    fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  // Users CRUD
  getUsers(): UserDoc[] {
    return this.data.users;
  }

  getUserById(id: string): UserDoc | undefined {
    return this.data.users.find(u => u.id === id);
  }

  getUserByEmail(email: string): UserDoc | undefined {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  createUser(user: Omit<UserDoc, 'id' | 'createdAt'>): UserDoc {
    const newUser: UserDoc = {
      ...user,
      id: Math.random().toString(36).substring(2, 11),
      createdAt: new Date().toISOString()
    };
    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  updateUser(id: string, updates: Partial<UserDoc>): UserDoc | undefined {
    const index = this.data.users.findIndex(u => u.id === id);
    if (index === -1) return undefined;
    this.data.users[index] = { ...this.data.users[index], ...updates };
    this.save();
    return this.data.users[index];
  }

  // Cities CRUD
  getCities(): CityDoc[] {
    return this.data.cities;
  }

  getCityById(id: string): CityDoc | undefined {
    return this.data.cities.find(c => c.id === id);
  }

  createCity(city: Omit<CityDoc, 'id'>): CityDoc {
    const newCity: CityDoc = {
      ...city,
      id: 'city_' + Math.random().toString(36).substring(2, 8)
    };
    this.data.cities.push(newCity);
    this.save();
    return newCity;
  }

  // Regions CRUD
  getRegions(): RegionDoc[] {
    return this.data.regions;
  }

  getRegionsByCity(cityId: string): RegionDoc[] {
    return this.data.regions.filter(r => r.cityId === cityId);
  }

  getRegionById(id: string): RegionDoc | undefined {
    return this.data.regions.find(r => r.id === id);
  }

  createRegion(region: Omit<RegionDoc, 'id'>): RegionDoc {
    const newRegion: RegionDoc = {
      ...region,
      id: 'region_' + Math.random().toString(36).substring(2, 8)
    };
    this.data.regions.push(newRegion);
    this.save();
    return newRegion;
  }

  // Departments CRUD
  getDepartments(): DepartmentDoc[] {
    return this.data.departments;
  }

  getDepartmentsByRegion(regionId: string): DepartmentDoc[] {
    return this.data.departments.filter(d => d.regionId === regionId);
  }

  getDepartmentById(id: string): DepartmentDoc | undefined {
    return this.data.departments.find(d => d.id === id);
  }

  createDepartment(dept: Omit<DepartmentDoc, 'id'>): DepartmentDoc {
    const newDept: DepartmentDoc = {
      ...dept,
      id: 'dept_' + Math.random().toString(36).substring(2, 8)
    };
    this.data.departments.push(newDept);
    this.save();
    return newDept;
  }

  // Reports CRUD
  getReports(): ReportDoc[] {
    return this.data.reports;
  }

  getReportById(id: string): ReportDoc | undefined {
    return this.data.reports.find(r => r.id === id);
  }

  createReport(report: Omit<ReportDoc, 'id' | 'createdAt' | 'upvotes' | 'downvotes' | 'timeline' | 'slaDeadline' | 'slaBreachRisk' | 'status'>): ReportDoc {
    const id = Math.random().toString(36).substring(2, 11);
    const now = new Date();
    
    // SLA logic based on severity
    let days = 5;
    if (report.severity === 'CRITICAL') days = 1;
    else if (report.severity === 'HIGH') days = 2;
    else if (report.severity === 'MEDIUM') days = 5;
    else if (report.severity === 'LOW') days = 10;
    
    const slaDeadline = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

    // Geolocation Mapping
    let mappedCityId = report.cityId;
    let mappedRegionId = report.regionId;

    if (!mappedRegionId) {
      // Find closest region
      const nearest = this.getNearestRegion(report.latitude, report.longitude, mappedCityId);
      if (nearest) {
        mappedRegionId = nearest.id;
        mappedCityId = nearest.cityId;
      }
    }

    const newReport: ReportDoc = {
      ...report,
      id,
      cityId: mappedCityId,
      regionId: mappedRegionId,
      status: 'REPORTED',
      slaDeadline,
      slaBreachRisk: false,
      upvotes: [],
      downvotes: [],
      createdAt: now.toISOString(),
      timeline: [
        {
          status: 'REPORTED',
          title: 'Issue Reported',
          description: `Citizen reported the issue: ${report.title}`,
          timestamp: now.toISOString(),
          updatedBy: 'Citizen'
        }
      ]
    };

    this.data.reports.push(newReport);
    this.save();
    return newReport;
  }

  updateReport(id: string, updates: Partial<ReportDoc>): ReportDoc | undefined {
    const index = this.data.reports.findIndex(r => r.id === id);
    if (index === -1) return undefined;

    this.data.reports[index] = {
      ...this.data.reports[index],
      ...updates
    };
    this.save();
    return this.data.reports[index];
  }

  // Comments CRUD
  getComments(reportId: string): CommentDoc[] {
    return this.data.comments.filter(c => c.reportId === reportId);
  }

  createComment(comment: Omit<CommentDoc, 'id' | 'createdAt'>): CommentDoc {
    const newComment: CommentDoc = {
      ...comment,
      id: Math.random().toString(36).substring(2, 11),
      createdAt: new Date().toISOString()
    };
    this.data.comments.push(newComment);
    this.save();
    return newComment;
  }

  // Geospatial closest lookup
  getNearestRegion(lat: number, lng: number, cityId?: string): RegionDoc | undefined {
    const regions = this.data.regions.filter(r => !cityId || r.cityId === cityId);
    if (regions.length === 0) return undefined;

    let nearest: RegionDoc | undefined = undefined;
    let minDistance = Infinity;

    for (const r of regions) {
      const dx = r.latitude - lat;
      const dy = r.longitude - lng;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < minDistance) {
        minDistance = dist;
        nearest = r;
      }
    }
    return nearest;
  }

  getReportsNear(lat: number, lng: number, radiusKm: number = 2): ReportDoc[] {
    const R = 6371; // Earth's radius in km
    return this.data.reports.filter(r => {
      const dLat = (r.latitude - lat) * (Math.PI / 180);
      const dLng = (r.longitude - lng) * (Math.PI / 180);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat * (Math.PI / 180)) *
          Math.cos(r.latitude * (Math.PI / 180)) *
          Math.sin(dLng / 2) *
          Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;
      return distance <= radiusKm;
    });
  }

  // Seeding
  private seed() {
    // 1. Seed Cities
    const cities: CityDoc[] = [
      { id: 'city_jaipur', name: 'Jaipur', state: 'Rajasthan', country: 'India', latitude: 26.9124, longitude: 75.7873 },
      { id: 'city_sf', name: 'San Francisco', state: 'California', country: 'USA', latitude: 37.7749, longitude: -122.4194 }
    ];

    // 2. Seed 5 Regions for Jaipur and 2 for SF
    const regions: RegionDoc[] = [
      // Jaipur Wards
      { id: 'region_ward12', cityId: 'city_jaipur', name: 'Ward 12 (Malviya Nagar)', latitude: 26.8530, longitude: 75.8250, radiusKm: 3 },
      { id: 'region_ward11', cityId: 'city_jaipur', name: 'Ward 11 (C-Scheme)', latitude: 26.9110, longitude: 75.8010, radiusKm: 2 },
      { id: 'region_ward10', cityId: 'city_jaipur', name: 'Ward 10 (Raja Park)', latitude: 26.8980, longitude: 75.8280, radiusKm: 2 },
      { id: 'region_ward9', cityId: 'city_jaipur', name: 'Ward 9 (Mansarovar)', latitude: 26.8540, longitude: 75.7560, radiusKm: 4 },
      { id: 'region_ward8', cityId: 'city_jaipur', name: 'Ward 8 (Vaishali Nagar)', latitude: 26.9060, longitude: 75.7360, radiusKm: 3 },
      
      // San Francisco Wards
      { id: 'region_sf_ward1', cityId: 'city_sf', name: 'Ward 1 (Downtown)', latitude: 37.7749, longitude: -122.4194, radiusKm: 2 },
      { id: 'region_sf_ward2', cityId: 'city_sf', name: 'Ward 2 (Mission)', latitude: 37.7599, longitude: -122.4148, radiusKm: 2 }
    ];

    // 3. Seed Departments within regions
    const departments: DepartmentDoc[] = [
      // Jaipur Ward 12
      { id: 'dept_roads_ward12', name: 'Roads Department', cityId: 'city_jaipur', regionId: 'region_ward12' },
      { id: 'dept_water_ward12', name: 'Water Department', cityId: 'city_jaipur', regionId: 'region_ward12' },
      { id: 'dept_sanitation_ward12', name: 'Sanitation Department', cityId: 'city_jaipur', regionId: 'region_ward12' },
      { id: 'dept_electricity_ward12', name: 'Electricity Department', cityId: 'city_jaipur', regionId: 'region_ward12' },
      { id: 'dept_parks_ward12', name: 'Parks Department', cityId: 'city_jaipur', regionId: 'region_ward12' },
      
      // Jaipur Ward 11
      { id: 'dept_roads_ward11', name: 'Roads Department', cityId: 'city_jaipur', regionId: 'region_ward11' },
      { id: 'dept_water_ward11', name: 'Water Department', cityId: 'city_jaipur', regionId: 'region_ward11' },

      // SF Ward 1
      { id: 'dept_roads_sf_ward1', name: 'Roads Department', cityId: 'city_sf', regionId: 'region_sf_ward1' },
      { id: 'dept_water_sf_ward1', name: 'Water Department', cityId: 'city_sf', regionId: 'region_sf_ward1' }
    ];

    // 4. Seed demo users with multi-region role-based access
    const users: UserDoc[] = [
      // Citizen
      {
        id: 'user_citizen',
        name: 'Jane Doe',
        email: 'jane@example.com',
        passwordHash: 'hash_password',
        role: 'CITIZEN',
        cityId: 'city_jaipur',
        regionId: 'region_ward12',
        createdAt: new Date().toISOString()
      },
      // Super Admin
      {
        id: 'user_admin',
        name: 'Super Admin Chief',
        email: 'superadmin@example.com',
        passwordHash: 'hash_password',
        role: 'SUPER_ADMIN',
        createdAt: new Date().toISOString()
      },
      {
        id: 'user_admin_legacy',
        name: 'Admin Chief',
        email: 'admin@example.com',
        passwordHash: 'hash_password',
        role: 'SUPER_ADMIN',
        createdAt: new Date().toISOString()
      },
      // Region Admin
      {
        id: 'user_region_admin',
        name: 'Jaipur Region Admin',
        email: 'regionadmin@example.com',
        passwordHash: 'hash_password',
        role: 'REGION_ADMIN',
        cityId: 'city_jaipur',
        regionId: 'region_ward12',
        createdAt: new Date().toISOString()
      },
      // Department Officer (assigned to Roads Dept in Ward 12 Jaipur)
      {
        id: 'user_officer',
        name: 'John Officer',
        email: 'officer@example.com',
        passwordHash: 'hash_password',
        role: 'OFFICER',
        cityId: 'city_jaipur',
        regionId: 'region_ward12',
        departmentId: 'dept_roads_ward12',
        createdAt: new Date().toISOString()
      },
      // Field Worker
      {
        id: 'user_worker',
        name: 'Dev Field Worker',
        email: 'worker@example.com',
        passwordHash: 'hash_password',
        role: 'FIELD_WORKER',
        cityId: 'city_jaipur',
        regionId: 'region_ward12',
        createdAt: new Date().toISOString()
      }
    ];

    // 5. Seed some active reports distributed across regions
    const now = new Date();
    const reports: ReportDoc[] = [
      {
        id: 'rep_1',
        title: 'Deep pothole on Pine Boulevard',
        description: 'Large potholes on the southbound lane near the school crossing. Cars are swerving to avoid it.',
        category: 'Roads & Pavements',
        severity: 'HIGH',
        status: 'ASSIGNED',
        latitude: 26.8535,
        longitude: 75.8255,
        address: '124 Pine Blvd, Malviya Nagar, Jaipur',
        imageUrl: 'https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=800&q=80',
        suggestedDepartment: 'Roads Department',
        priorityScore: 85,
        confidence: 96,
        slaDeadline: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        slaBreachRisk: false,
        upvotes: ['user_citizen'],
        downvotes: [],
        createdAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        assignedWorker: 'Dev Field Worker',
        cityId: 'city_jaipur',
        regionId: 'region_ward12',
        departmentId: 'dept_roads_ward12',
        userId: 'user_citizen',
        timeline: [
          {
            status: 'REPORTED',
            title: 'Issue Reported',
            description: 'Citizen reported the issue with image evidence.',
            timestamp: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Citizen'
          },
          {
            status: 'VERIFIED',
            title: 'Verified by AI',
            description: 'AI vision confirmed issue authenticity and calculated priority index.',
            timestamp: new Date(now.getTime() - 23 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Community Saver AI'
          },
          {
            status: 'ASSIGNED',
            title: 'Assigned to Officer',
            description: 'Smart routing system assigned this to Roads Department (Officer John).',
            timestamp: new Date(now.getTime() - 22 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'System Dispatch'
          }
        ]
      },
      {
        id: 'rep_2',
        title: 'Water pipe leak near parkway entrance',
        description: 'A large burst pipe is gushing water onto the pedestrian lane causing massive puddle pooling.',
        category: 'Water & Utilities',
        severity: 'CRITICAL',
        status: 'IN_PROGRESS',
        latitude: 26.8520,
        longitude: 75.8240,
        address: 'Parkway Dr & Oak Rd, Malviya Nagar, Jaipur',
        imageUrl: 'https://images.unsplash.com/photo-1542013936693-8848e5740a7a?auto=format&fit=crop&w=800&q=80',
        suggestedDepartment: 'Water Department',
        priorityScore: 94,
        confidence: 99,
        slaDeadline: new Date(now.getTime() - 1 * 60 * 60 * 1000).toISOString(), // SLA Breached
        slaBreachRisk: true,
        upvotes: ['user_citizen', 'user_admin'],
        downvotes: [],
        createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        assignedWorker: 'Dev Field Worker',
        cityId: 'city_jaipur',
        regionId: 'region_ward12',
        departmentId: 'dept_water_ward12',
        userId: 'user_citizen',
        timeline: [
          {
            status: 'REPORTED',
            title: 'Issue Reported',
            description: 'Citizen filed critical water emergency.',
            timestamp: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Citizen'
          },
          {
            status: 'VERIFIED',
            title: 'Verified',
            description: 'Community confirmed the issue and AI flagged it critical.',
            timestamp: new Date(now.getTime() - 47 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'System'
          },
          {
            status: 'IN_PROGRESS',
            title: 'Dispatched & Commenced',
            description: 'SLA priority response activated. Crew dispatched to contain the pipeline.',
            timestamp: new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Water Department'
          }
        ]
      },
      {
        id: 'rep_3',
        title: 'Dumped Garbage near market entrance',
        description: 'A huge pile of household garbage bags dumped on the main street pathway causing terrible stench.',
        category: 'Sanitation & Waste',
        severity: 'MEDIUM',
        status: 'REPORTED',
        latitude: 26.9120,
        longitude: 75.8020,
        address: 'Bapu Bazaar Main Gate, C-Scheme, Jaipur',
        imageUrl: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80',
        suggestedDepartment: 'Sanitation Department',
        priorityScore: 55,
        confidence: 88,
        slaDeadline: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        slaBreachRisk: false,
        upvotes: [],
        downvotes: [],
        createdAt: new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString(),
        cityId: 'city_jaipur',
        regionId: 'region_ward11',
        departmentId: 'dept_roads_ward11',
        userId: 'user_citizen',
        timeline: [
          {
            status: 'REPORTED',
            title: 'Issue Reported',
            description: 'Citizen filed waste sanitation issue.',
            timestamp: new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Citizen'
          }
        ]
      },
      {
        id: 'rep_4',
        title: 'Flickering Streetlight Near Substation',
        description: 'Streetlight is flickering rapidly causing darkness hazards in evenings on main corner.',
        category: 'Electricity & Lights',
        severity: 'LOW',
        status: 'REPORTED',
        latitude: 37.7745,
        longitude: -122.4190,
        address: '10th & Mission St, San Francisco, CA',
        imageUrl: 'https://images.unsplash.com/photo-1509395062183-67c5ad6faff9?auto=format&fit=crop&w=800&q=80',
        suggestedDepartment: 'Electricity Department',
        priorityScore: 35,
        confidence: 90,
        slaDeadline: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        slaBreachRisk: false,
        upvotes: [],
        downvotes: [],
        createdAt: new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString(),
        cityId: 'city_sf',
        regionId: 'region_sf_ward1',
        departmentId: 'dept_roads_sf_ward1',
        timeline: [
          {
            status: 'REPORTED',
            title: 'Issue Reported',
            description: 'Flickering corner light registered.',
            timestamp: new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Citizen'
          }
        ]
      },
      {
        id: 'rep_5',
        title: 'Broken playground swing in Central Park',
        description: 'One of the child swings in the main play zone has a broken chain, posing a danger to toddlers.',
        category: 'Parks & Public Spaces',
        severity: 'MEDIUM',
        status: 'COMMUNITY_VERIFIED',
        latitude: 26.8530,
        longitude: 75.8248,
        address: 'Central Park Play Area, Malviya Nagar, Jaipur',
        imageUrl: 'https://images.unsplash.com/photo-1588072432836-e10032774350?auto=format&fit=crop&w=800&q=80',
        suggestedDepartment: 'Parks Department',
        priorityScore: 48,
        confidence: 92,
        slaDeadline: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        slaBreachRisk: false,
        upvotes: ['user_admin', 'user_region_admin'],
        downvotes: [],
        createdAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        resolverPhotoUrl: 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=800&q=80',
        resolutionNote: 'Replaced the rusted iron chains with heavy-duty polymer coated safety chains and verified swing height balance.',
        cityId: 'city_jaipur',
        regionId: 'region_ward12',
        departmentId: 'dept_parks_ward12',
        userId: 'user_citizen',
        resolutionVerification: {
          isResolved: true,
          resolutionConfidence: 98,
          remainingIssue: 'None. All chains and connectors secured.',
          recommendation: 'No further action. Close ticket.',
          verifiedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString()
        },
        timeline: [
          {
            status: 'REPORTED',
            title: 'Issue Reported',
            description: 'Citizen flagged broken toddler swing safety hazard.',
            timestamp: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Citizen'
          },
          {
            status: 'VERIFIED',
            title: 'Verified by AI',
            description: 'Computer Vision identified critical structural fatigue in swing chain.',
            timestamp: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000 + 1 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Community Saver AI'
          },
          {
            status: 'ASSIGNED',
            title: 'Assigned to Parks Dept',
            description: 'Ticket automatically routed to Parks maintenance crew.',
            timestamp: new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'System Routing'
          },
          {
            status: 'IN_PROGRESS',
            title: 'Repair Commenced',
            description: 'Work order accepted by maintenance team and dispatched.',
            timestamp: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Parks Department'
          },
          {
            status: 'RESOLVED',
            title: 'Resolved by Crew',
            description: 'Crew installed a brand new chain swing assembly and uploaded proof.',
            timestamp: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Parks Maintenance Crew'
          },
          {
            status: 'COMMUNITY_VERIFIED',
            title: 'Community Verified',
            description: 'Two nearby residents successfully verified and signed off the repair.',
            timestamp: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Community Referees'
          }
        ]
      },
      {
        id: 'rep_6',
        title: 'Overflowing garbage container in Main Market',
        description: 'Commercial bins are completely full. Garbage bags are piled on the side attracting stray animals.',
        category: 'Sanitation & Waste',
        severity: 'HIGH',
        status: 'RESOLVED',
        latitude: 26.8545,
        longitude: 75.8260,
        address: 'Market Entrance Gate 3, Malviya Nagar, Jaipur',
        imageUrl: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80',
        suggestedDepartment: 'Sanitation Department',
        priorityScore: 78,
        confidence: 95,
        slaDeadline: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        slaBreachRisk: false,
        upvotes: ['user_region_admin'],
        downvotes: [],
        createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        resolverPhotoUrl: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80',
        resolutionNote: 'Sanitation truck cleared the backlog and sanitized the vicinity with disinfectants.',
        cityId: 'city_jaipur',
        regionId: 'region_ward12',
        departmentId: 'dept_sanitation_ward12',
        userId: 'user_citizen',
        resolutionVerification: {
          isResolved: true,
          resolutionConfidence: 96,
          remainingIssue: 'Container empty. Minor surface sweep needed.',
          recommendation: 'Scheduled routine clearance twice weekly.',
          verifiedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString()
        },
        timeline: [
          {
            status: 'REPORTED',
            title: 'Issue Reported',
            description: 'Garbage dump reported.',
            timestamp: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Citizen'
          },
          {
            status: 'VERIFIED',
            title: 'AI Verification Complete',
            description: 'AI classified as Sanitation issue and flagged high severity.',
            timestamp: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000 + 15 * 60 * 1000).toISOString(),
            updatedBy: 'Community Saver AI'
          },
          {
            status: 'ASSIGNED',
            title: 'Assigned to Sanitation Unit',
            description: 'Routed to Waste Disposal Team 3.',
            timestamp: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'System dispatcher'
          },
          {
            status: 'RESOLVED',
            title: 'Resolved by Sanitation Unit',
            description: 'Clearance complete and chemical sanitizers sprayed.',
            timestamp: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            updatedBy: 'Sanitation Crew'
          }
        ]
      }
    ];

    // 6. Seed comments
    const comments: CommentDoc[] = [
      {
        id: 'com_1',
        reportId: 'rep_1',
        userId: 'user_officer',
        userName: 'John Officer',
        userRole: 'OFFICER',
        text: 'Inspected the pothole in Malviya Nagar. Team scheduled to fill asphalt tomorrow morning.',
        createdAt: new Date(now.getTime() - 18 * 60 * 60 * 1000).toISOString(),
        isOfficial: true
      },
      {
        id: 'com_2',
        reportId: 'rep_1',
        userId: 'user_citizen',
        userName: 'Jane Doe',
        userRole: 'CITIZEN',
        text: 'Thank you! It was getting really dangerous near our house.',
        createdAt: new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString()
      }
    ];

    this.data = { users, reports, comments, cities, regions, departments };
    this.save();
  }
}

export const db = new FileDatabase();
