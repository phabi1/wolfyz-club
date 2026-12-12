/** Notification of the inbox of the signed-in user (notifications service). */
export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  /** Absolute path in the club application, or URL. */
  link: string | null;
  data: Record<string, unknown>;
  read: boolean;
  readAt: Date | null;
  createdAt: Date;
}

export interface NotificationPage {
  items: AppNotification[];
  unreadCount: number;
  /** "before" of the next (older) page, null on the last one. */
  next: string | null;
}
