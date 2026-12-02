import {
  Client,
  Account,
  Databases,
  ID,
  Query,
  Permission,
  Role
} from "appwrite";

export const APPWRITE_ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
export const APPWRITE_PROJECT_ID = "6b105280001d36e34505";
export const APPWRITE_DATABASE_ID = "6b105356001a4875b31f";
export const APPWRITE_TABLE_ID = "6b1053650017cfdb2208";
export const APPWRITE_VOTES_TABLE_ID = "votes";

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

const account = new Account(client);
const databases = new Databases(client);

export function isAdminUser(user) {
  return Boolean(
    user && Array.isArray(user.labels) && user.labels.includes("admin")
  );
}

export async function getCurrentUser() {
  try {
    return await account.get();
  } catch (error) {
    return null;
  }
}

export async function signIn(email, password) {
  await account.createEmailPasswordSession(email.trim(), password);
  return await account.get();
}

export async function signUp(name, email, password) {
  await account.create(ID.unique(), email.trim(), password, name.trim());
  return await signIn(email, password);
}

export async function signOut() {
  try {
    await account.deleteSession("current");
  } catch (error) {
    // Ignore if session already expired
  }
}

function mapDocToReport(doc) {
  return {
    id: doc.$id,
    category: doc.category,
    severity: doc.severity || "Medium",
    description: doc.description,
    location: doc.location,
    latitude: doc.latitude,
    longitude: doc.longitude,
    status: doc.status || "Reported",
    stillThereCount: doc.stillThereCount || 0,
    fixedCount: doc.fixedCount || 0,
    userId: doc.userId || "",
    createdAt: doc.createdAt || Date.now(),
    fromCloud: true,
    syncStatus: "synced"
  };
}

export async function fetchAppwriteReports(offset = 0, limit = 25) {
  const res = await databases.listDocuments(
    APPWRITE_DATABASE_ID,
    APPWRITE_TABLE_ID,
    [
      Query.orderDesc("createdAt"),
      Query.limit(limit),
      Query.offset(offset)
    ]
  );
  return {
    documents: res.documents.map(mapDocToReport),
    total: typeof res.total === "number" ? res.total : res.documents.length
  };
}

export async function createAppwriteReport(report) {
  if (!report.userId) {
    throw new Error("User ID is required to create a cloud report.");
  }

  const permissions = [
    Permission.read(Role.any()),
    Permission.update(Role.user(report.userId)),
    Permission.delete(Role.user(report.userId))
  ];

  const doc = await databases.createDocument(
    APPWRITE_DATABASE_ID,
    APPWRITE_TABLE_ID,
    ID.unique(),
    {
      category: report.category,
      severity: report.severity || "Medium",
      description: report.description,
      location: report.location,
      latitude: report.latitude,
      longitude: report.longitude,
      status: report.status || "Reported",
      stillThereCount: report.stillThereCount || 0,
      fixedCount: report.fixedCount || 0,
      userId: report.userId,
      createdAt: report.createdAt || Date.now()
    },
    permissions
  );
  return mapDocToReport(doc);
}

export async function updateAppwriteReport(id, fields) {
  return await databases.updateDocument(
    APPWRITE_DATABASE_ID,
    APPWRITE_TABLE_ID,
    id,
    fields
  );
}

export async function deleteAppwriteReport(id) {
  return await databases.deleteDocument(
    APPWRITE_DATABASE_ID,
    APPWRITE_TABLE_ID,
    id
  );
}

// Optional per-user vote record in Appwrite "votes" table (if configured)
export async function recordAppwriteVote(reportId, userId, voteType) {
  const existing = await databases.listDocuments(
    APPWRITE_DATABASE_ID,
    APPWRITE_VOTES_TABLE_ID,
    [
      Query.equal("reportId", reportId),
      Query.equal("userId", userId),
      Query.limit(1)
    ]
  );

  if (existing.documents.length > 0) {
    const doc = existing.documents[0];
    if (doc.voteType !== voteType) {
      await databases.updateDocument(
        APPWRITE_DATABASE_ID,
        APPWRITE_VOTES_TABLE_ID,
        doc.$id,
        { voteType }
      );
    }
  } else {
    await databases.createDocument(
      APPWRITE_DATABASE_ID,
      APPWRITE_VOTES_TABLE_ID,
      ID.unique(),
      {
        reportId,
        userId,
        voteType
      },
      [
        Permission.read(Role.any()),
        Permission.update(Role.user(userId)),
        Permission.delete(Role.user(userId))
      ]
    );
  }
}
