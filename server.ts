import express from "express";
import path from "path";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import dotenv from "dotenv";

dotenv.config();

const PORT = 3000;
const DB_PATH = path.join(process.cwd(), "db.json");
const JWT_SECRET = process.env.JWT_SECRET || "default_secret_batch24";

// Initialize Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "batch24",
    allowed_formats: ["jpg", "png", "jpeg", "webp", "gif"],
  } as any,
});

const upload = multer({ storage: storage });

// Database initialization
if (!fs.existsSync(DB_PATH)) {
  const adminPassword = bcrypt.hashSync("admin123", 10);
  const studentPassword = bcrypt.hashSync("student123", 10);

  const initialData = {
    users: [
      {
        id: "admin-id",
        name: "Super Admin",
        email: "legendarybatch24@gmail.com",
        password: adminPassword,
        studentId: "AD-001",
        role: "superadmin",
        status: "approved",
        avatar: "/img/reunion.jpg",
        createdAt: new Date().toISOString()
      },
      {
        id: "student-id",
        name: "Test Student",
        email: "student@l24.com",
        password: studentPassword,
        studentId: "ST-001",
        role: "student",
        status: "approved",
        avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Student",
        createdAt: new Date().toISOString()
      },
      {
        id: "pending-id",
        name: "Pending Member",
        email: "pending@l24.com",
        password: studentPassword,
        studentId: "ST-002",
        role: "student",
        status: "pending",
        avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Pending",
        createdAt: new Date().toISOString()
      },
      {
        id: "legendary-batch-24",
        name: "Legendary Batch 24",
        role: "group",
        status: "approved",
        isGroup: true,
        avatar: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=100&h=100&fit=crop",
        createdAt: new Date().toISOString()
      }
    ],
    posts: [
      {
        id: "post1",
        userId: "admin-id",
        userName: "Super Admin",
        userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Admin",
        content: "Welcome to Legendary Batch 24! This is our private space to share memories and stay connected. 🚀",
        media: [{ url: "https://images.unsplash.com/photo-1523240715632-d984bb4b9106?auto=format&fit=crop&q=80&w=1000", type: "image" }],
        likes: ["student-id"],
        comments: [
          { id: "c1", userId: "student-id", userName: "Test Student", userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Student", content: "Great initiative! Glad to be part of this batch.", createdAt: new Date().toISOString() }
        ],
        createdAt: new Date(Date.now() - 3600000).toISOString()
      },
      {
        id: "post2",
        userId: "student-id",
        userName: "Test Student",
        userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Student",
        content: "Remember our last tour? Those were the days! ❤️",
        media: [{ url: "https://images.unsplash.com/photo-1539635278303-d4002c07dee3?auto=format&fit=crop&q=80&w=1000", type: "image" }],
        likes: ["admin-id"],
        comments: [],
        createdAt: new Date(Date.now() - 7200000).toISOString()
      }
    ],
    messages: [
      { id: "m1", senderId: "admin-id", receiverId: "student-id", content: "Hey, did you check the archive?", isGroup: false, createdAt: new Date().toISOString() }
    ],
    notifications: [],
    archive: [
      { 
        id: "1", 
        name: "Coaching Memories", 
        type: "folder", 
        items: [
          { id: "a1", name: "Science Class.jpg", url: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&q=80&w=800", type: "image", createdAt: new Date().toISOString() }
        ] 
      },
      { id: "2", name: "SSC Time", type: "folder", items: [] },
      { id: "3", name: "Tours", type: "folder", items: [] },
      { id: "4", name: "Farewell", type: "folder", items: [] },
    ],
    settings: {
      discoveryAllowed: true,
    }
  };
  fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2));
}

function getDB() {
  return JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
}

function saveDB(data: any) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  app.use(express.json());

  // Ensure superadmin exists with correct status
  const db = getDB();
  const adminIndex = db.users.findIndex((u: any) => u.email === "legendarybatch24@gmail.com");
  if (adminIndex === -1) {
    const adminPassword = bcrypt.hashSync("admin123", 10);
    db.users.push({
      id: "admin-id-" + Date.now(),
      name: "Super Admin",
      email: "legendarybatch24@gmail.com",
      password: adminPassword,
      studentId: "AD-001",
      role: "superadmin",
      status: "approved",
      avatar: "/img/reunion.jpg",
      createdAt: new Date().toISOString()
    });
    saveDB(db);
  } else if (db.users[adminIndex].status !== "approved") {
    db.users[adminIndex].status = "approved";
    db.users[adminIndex].role = "superadmin";
    saveDB(db);
  }

  // Auth Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: "Access denied" });

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.status(403).json({ error: "Invalid token" });
      
      const db = getDB();
      const dbUser = db.users.find((u: any) => u.id === user.id);
      if (!dbUser || dbUser.status !== "approved") {
        return res.status(403).json({ error: "Account pending approval or blocked" });
      }

      req.user = user;
      next();
    });
  };

  // --- API ROUTES ---

  // Auth Routes
  app.post("/api/auth/register", async (req, res) => {
    const { name, email, password, studentId } = req.body;
    const db = getDB();

    if (db.users.find((u: any) => u.email === email)) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: Date.now().toString(),
      name,
      email,
      password: hashedPassword,
      studentId,
      role: email === "legendarybatch24@gmail.com" ? "superadmin" : "student",
      status: email === "legendarybatch24@gmail.com" ? "approved" : "pending",
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`,
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);

    // Notify superadmin of new registration
    const admin = db.users.find((u: any) => u.role === "superadmin");
    if (admin && newUser.role !== "superadmin") {
      if (!db.notifications) db.notifications = [];
      const notification = {
        id: Date.now().toString() + Math.random(),
        userId: admin.id,
        type: "admin",
        content: `New student registration: ${newUser.name} is waiting for approval`,
        seen: false,
        createdAt: new Date().toISOString()
      };
      db.notifications.push(notification);
      io.to(admin.id).emit("new_notification", notification);
    }

    saveDB(db);

    res.json({ message: "Registration successful. Please wait for admin approval." });
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const db = getDB();
    const user = db.users.find((u: any) => u.email === email);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (user.status === "pending") {
      return res.status(403).json({ error: "Account pending approval" });
    }
    
    if (user.status === "blocked") {
      return res.status(403).json({ error: "Account blocked" });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar } });
  });

  app.get("/api/auth/me", authenticateToken, (req: any, res) => {
    const db = getDB();
    const user = db.users.find((u: any) => u.id === req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar });
  });

  // Feed Routes
  app.get("/api/posts", authenticateToken, (req, res) => {
    const db = getDB();
    const sortedPosts = [...db.posts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(sortedPosts);
  });

  app.post("/api/posts", authenticateToken, upload.array("media", 4), (req: any, res) => {
    const { content, mentions } = req.body;
    const media = (req.files as any[])?.map(f => ({ url: f.path, type: f.mimetype.startsWith('video') ? 'video' : 'image' })) || [];
    const db = getDB();
    
    const newPost = {
      id: Date.now().toString(),
      userId: req.user.id,
      userName: db.users.find((u: any) => u.id === req.user.id)?.name || "Unknown",
      userAvatar: db.users.find((u: any) => u.id === req.user.id)?.avatar,
      content,
      media,
      mentions: mentions ? JSON.parse(mentions) : [],
      likes: [],
      comments: [],
      createdAt: new Date().toISOString()
    };

    db.posts.push(newPost);

    // Create notifications for mentions
    if (newPost.mentions && Array.isArray(newPost.mentions)) {
      if (!db.notifications) db.notifications = [];
      newPost.mentions.forEach((mentionedUserId: string) => {
        if (mentionedUserId !== req.user.id) {
          const notification = {
            id: Date.now().toString() + Math.random(),
            userId: mentionedUserId,
            type: "mention",
            content: `${newPost.userName} mentioned you in a post`,
            postId: newPost.id,
            seen: false,
            createdAt: new Date().toISOString()
          };
          db.notifications.push(notification);
          io.to(mentionedUserId).emit("new_notification", notification);
        }
      });
    }

    saveDB(db);
    
    io.emit("new_post", newPost);
    res.json(newPost);
  });

  app.post("/api/posts/:id/like", authenticateToken, (req: any, res) => {
    const db = getDB();
    const post = db.posts.find((p: any) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: "Post not found" });

    const likeIndex = post.likes.indexOf(req.user.id);
    if (likeIndex > -1) {
      post.likes.splice(likeIndex, 1);
    } else {
      post.likes.push(req.user.id);
      
      // Notify post owner
      if (post.userId !== req.user.id) {
        if (!db.notifications) db.notifications = [];
        const user = db.users.find((u: any) => u.id === req.user.id);
        const notification = {
          id: Date.now().toString() + Math.random(),
          userId: post.userId,
          type: "like",
          content: `${user?.name || 'Someone'} liked your post`,
          postId: post.id,
          seen: false,
          createdAt: new Date().toISOString()
        };
        db.notifications.push(notification);
        io.to(post.userId).emit("new_notification", notification);
      }
    }

    saveDB(db);
    io.emit("post_updated", post);
    res.json(post);
  });

  app.post("/api/posts/:id/comment", authenticateToken, (req: any, res) => {
    const { content } = req.body;
    const db = getDB();
    const post = db.posts.find((p: any) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: "Post not found" });

    const comment = {
      id: Date.now().toString(),
      userId: req.user.id,
      userName: db.users.find((u: any) => u.id === req.user.id)?.name || "Unknown",
      userAvatar: db.users.find((u: any) => u.id === req.user.id)?.avatar,
      content,
      createdAt: new Date().toISOString()
    };

    post.comments.push(comment);

    // Notify post owner
    if (post.userId !== req.user.id) {
      if (!db.notifications) db.notifications = [];
      const notification = {
        id: Date.now().toString() + Math.random(),
        userId: post.userId,
        type: "comment",
        content: `${comment.userName} commented on your post`,
        postId: post.id,
        seen: false,
        createdAt: new Date().toISOString()
      };
      db.notifications.push(notification);
      io.to(post.userId).emit("new_notification", notification);
    }

    saveDB(db);
    io.emit("post_updated", post);
    res.json(comment);
  });

  // Archive Routes
  app.get("/api/messages/all", authenticateToken, (req: any, res) => {
    const db = getDB();
    const myMessages = db.messages.filter((m: any) => 
      m.senderId === req.user.id || m.receiverId === req.user.id || (m.isGroup && m.receiverId === "legendary-batch-24")
    );
    res.json(myMessages);
  });

  app.get("/api/archive", authenticateToken, (req, res) => {
    const db = getDB();
    res.json(db.archive);
  });

  app.post("/api/archive/folder", authenticateToken, (req: any, res) => {
    if (req.user.role !== "superadmin") return res.status(403).json({ error: "Unauthorized" });
    const { name, parentId } = req.body;
    const db = getDB();
    
    const newFolder = { id: Date.now().toString(), name, type: "folder", items: [] };
    
    if (parentId) {
      const findAndAdd = (items: any[]) => {
        for (const item of items) {
          if (item.id === parentId && item.type === "folder") {
            item.items.push(newFolder);
            return true;
          }
          if (item.items && findAndAdd(item.items)) return true;
        }
        return false;
      };
      findAndAdd(db.archive);
    } else {
      db.archive.push(newFolder);
    }

    saveDB(db);
    res.json(newFolder);
  });

  app.post("/api/archive/upload", authenticateToken, upload.single("file"), (req: any, res) => {
    if (req.user.role !== "superadmin") return res.status(403).json({ error: "Unauthorized" });
    const { folderId } = req.body;
    const fileUrl = req.file?.path;
    const db = getDB();
    
    const newItem = {
      id: Date.now().toString(),
      name: req.file?.originalname,
      url: fileUrl,
      type: req.file?.mimetype.startsWith('video') ? 'video' : 'image',
      createdAt: new Date().toISOString()
    };

    const findAndAdd = (items: any[]) => {
      for (const item of items) {
        if (item.id === folderId && item.type === "folder") {
          item.items.push(newItem);
          return true;
        }
        if (item.items && findAndAdd(item.items)) return true;
      }
      return false;
    };

    if (folderId) {
      findAndAdd(db.archive);
    } else {
      db.archive.push(newItem);
    }
    saveDB(db);
    res.json(newItem);
  });

  // Admin Routes
  app.get("/api/admin/users", authenticateToken, (req: any, res) => {
    if (req.user.role !== "superadmin") return res.status(403).json({ error: "Unauthorized" });
    const db = getDB();
    res.json(db.users.map((u: any) => ({ 
      id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, studentId: u.studentId, createdAt: u.createdAt 
    })));
  });

  // Profile Routes
  app.patch("/api/profile", authenticateToken, (req: any, res) => {
    const db = getDB();
    const userIndex = db.users.findIndex((u: any) => u.id === req.user.id);
    if (userIndex === -1) return res.status(404).json({ error: "User not found" });

    const { name, avatar } = req.body;
    if (name) db.users[userIndex].name = name;
    if (avatar) db.users[userIndex].avatar = avatar;

    saveDB(db);
    res.json({ id: db.users[userIndex].id, name: db.users[userIndex].name, email: db.users[userIndex].email, role: db.users[userIndex].role, avatar: db.users[userIndex].avatar });
  });

  app.get("/api/messages/:otherId", authenticateToken, (req: any, res) => {
    const { otherId } = req.params;
    const db = getDB();
    const chatHistory = db.messages.filter((m: any) => 
      (m.isGroup && m.receiverId === otherId) ||
      (!m.isGroup && ((m.senderId === req.user.id && m.receiverId === otherId) || (m.senderId === otherId && m.receiverId === req.user.id)))
    );
    res.json(chatHistory);
  });

  // Chat Management Routes
  app.delete("/api/chats/:id", authenticateToken, (req: any, res) => {
    const { id } = req.params;
    const db = getDB();
    // In a real app, this would hide the chat for the user. 
    // Here we'll just remove messages for simplicity or mark as hidden.
    db.messages = db.messages.filter((m: any) => 
      !((m.senderId === req.user.id && m.receiverId === id) || (m.senderId === id && m.receiverId === req.user.id))
    );
    saveDB(db);
    res.json({ success: true });
  });

  app.post("/api/chats/mute", authenticateToken, (req: any, res) => {
    // Mock mute logic - would normally save to user preferences in DB
    res.json({ success: true });
  });

  // Public User Directory (for Chat)
  app.get("/api/users", authenticateToken, (req, res) => {
    const db = getDB();
    const approvedUsers = db.users
      .filter((u: any) => u.status === "approved")
      .map((u: any) => ({
        id: u.id,
        name: u.name,
        avatar: u.avatar,
        role: u.role
      }));
    res.json(approvedUsers);
  });

  // Notification Routes
  app.get("/api/notifications", authenticateToken, (req: any, res) => {
    const db = getDB();
    if (!db.notifications) return res.json([]);
    const myNotifications = db.notifications
      .filter((n: any) => n.userId === req.user.id)
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(myNotifications);
  });

  app.patch("/api/notifications/mark-seen", authenticateToken, (req: any, res) => {
    const db = getDB();
    if (!db.notifications) return res.json({ success: true });
    db.notifications.forEach((n: any) => {
      if (n.userId === req.user.id) n.seen = true;
    });
    saveDB(db);
    res.json({ success: true });
  });

  app.patch("/api/admin/users/:id", authenticateToken, (req: any, res) => {
    if (req.user.role !== "superadmin") return res.status(403).json({ error: "Unauthorized" });
    const db = getDB();
    const userIndex = db.users.findIndex((u: any) => u.id === req.params.id);
    if (userIndex === -1) return res.status(404).json({ error: "User not found" });
    
    db.users[userIndex] = { ...db.users[userIndex], ...req.body };
    
    // Notify user of status change
    if (req.body.status) {
      if (!db.notifications) db.notifications = [];
      const notification = {
        id: Date.now().toString() + Math.random(),
        userId: db.users[userIndex].id,
        type: "system",
        content: `Your account status has been updated to: ${req.body.status}`,
        seen: false,
        createdAt: new Date().toISOString()
      };
      db.notifications.push(notification);
      io.to(db.users[userIndex].id).emit("new_notification", notification);
    }

    saveDB(db);
    res.json(db.users[userIndex]);
  });

  // API 404 fallback
  app.use("/api/*", (req, res) => {
    res.status(404).json({ error: `API route ${req.method} ${req.originalUrl} not found` });
  });

  // Global error handler
  app.use((err: any, req: any, res: any, next: any) => {
    console.error(err);
    res.status(500).json({ error: err.message || "Internal Server Error" });
  });

  // --- SOCKET.IO HANDLING ---
  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join_chat", (userId) => {
      socket.join(userId);
      socket.join("legendary-batch-24");
    });

    socket.on("send_message", (data) => {
      const { senderId, receiverId, content, isGroup, replyTo } = data;
      const db = getDB();
      const newMessage = {
        id: Date.now().toString(),
        senderId,
        receiverId,
        content,
        isGroup,
        replyTo, 
        reactions: {}, 
        seen: false,
        createdAt: new Date().toISOString()
      };
      
      db.messages.push(newMessage);
      saveDB(db);

      if (isGroup) {
        io.to(receiverId).emit("receive_message", newMessage);
      } else {
        io.to(receiverId).emit("receive_message", newMessage);
        socket.emit("receive_message", newMessage);

        if (!db.notifications) db.notifications = [];
        const sender = db.users.find((u: any) => u.id === senderId);
        db.notifications.push({
          id: Date.now().toString() + Math.random(),
          userId: receiverId,
          type: "message",
          content: `${sender?.name}: ${content.substring(0, 30)}${content.length > 30 ? '...' : ''}`,
          seen: false,
          createdAt: new Date().toISOString()
        });
        saveDB(db);
        io.to(receiverId).emit("new_notification", db.notifications[db.notifications.length-1]);
      }
    });

    socket.on("mark_seen", (data) => {
      const { messageIds, userId } = data;
      const db = getDB();
      let changed = false;
      db.messages.forEach((m: any) => {
        if (messageIds.includes(m.id) && m.receiverId === userId) {
          m.seen = true;
          changed = true;
        }
      });
      if (changed) {
        saveDB(db);
        // Notify the sender that messages were seen
        const firstMsg = db.messages.find((m: any) => messageIds.includes(m.id));
        if (firstMsg) {
          io.to(firstMsg.senderId).emit("messages_seen", { messageIds, seenBy: userId });
        }
      }
    });

    socket.on("react_message", (data) => {
      const { messageId, userId, reaction } = data;
      const db = getDB();
      const msg = db.messages.find((m: any) => m.id === messageId);
      if (msg) {
        if (!msg.reactions) msg.reactions = {};
        
        // Remove user's previous reaction if any
        Object.keys(msg.reactions).forEach(r => {
          msg.reactions[r] = msg.reactions[r].filter((id: string) => id !== userId);
          if (msg.reactions[r].length === 0) delete msg.reactions[r];
        });

        // Add new reaction
        if (reaction) {
          if (!msg.reactions[reaction]) msg.reactions[reaction] = [];
          msg.reactions[reaction].push(userId);
        }

        saveDB(db);
        io.to(msg.senderId).to(msg.receiverId).emit("message_updated", msg);
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected");
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
