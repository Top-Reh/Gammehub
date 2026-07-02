export const adminUser = {
  username: 'ONIC Esports',
  role: 'admin',
  avatar: 'https://api.dicebear.com/7.x/shapes/svg?seed=onic',
  bio: 'Official ONIC Esports page — match updates, schedules, highlights.',
  verified: true,
  stats: { posts: 128, followers: 482000, liveHours: 312 },
};
 
export const normalUser = {
  username: 'shadow_viper99',
  role: 'user',
  avatar: 'https://api.dicebear.com/7.x/shapes/svg?seed=viper',
  bio: 'MLBB enthusiast. Always hyped for ONIC.',
  stats: { saved: 34, liked: 212, following: 18 },
};
 
export const adminPosts = [
  {
    id: 'p1',
    caption: 'GG! ONIC takes Game 3 vs RRQ Hoshi. Onto the next round 🔥',
    thumbnail: 'https://api.dicebear.com/7.x/shapes/svg?seed=match1',
    postedTime: '2026-06-24T10:30:00Z',
    likes: 1820,
    comments: 96,
    shares: 211,
  },
  {
    id: 'p2',
    caption: 'Starting lineup for tonight\'s match against Blacklist International.',
    thumbnail: 'https://api.dicebear.com/7.x/shapes/svg?seed=lineup',
    postedTime: '2026-06-23T15:00:00Z',
    likes: 940,
    comments: 58,
    shares: 77,
  },
];
 
export const adminSchedule = [
  {
    id: 's1',
    matchup: 'ONIC vs RRQ Hoshi',
    date: '2026-06-26T19:00:00Z',
    platform: 'YouTube',
    status: 'upcoming',
  },
  {
    id: 's2',
    matchup: 'ONIC vs Geek Fam',
    date: '2026-06-29T19:00:00Z',
    platform: 'Facebook Gaming',
    status: 'upcoming',
  },
];
 
export const adminNotifications = [
  { id: 'n1', type: 'like', text: 'viper_99 and 211 others liked your post', time: '12m ago' },
  { id: 'n2', type: 'comment', text: 'falcon_fan commented: "let\'s go ONIC!"', time: '38m ago' },
  { id: 'n3', type: 'deadline', text: 'Stream schedule for ONIC vs RRQ starts in 1 hour', time: '1h' },
];
 
export const userNotifications = [
  { id: 'n1', type: 'reply', text: 'ONIC Esports replied to your comment', time: '5m ago' },
  { id: 'n2', type: 'like', text: 'progamer_x liked your comment', time: '20m ago' },
  { id: 'n3', type: 'live', text: 'ONIC Esports is going live now', time: '1h ago' },
];
 
export const savedPosts = adminPosts;