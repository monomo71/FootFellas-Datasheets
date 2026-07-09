const usersStorageKey = 'footfellas-datasheets-users';

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
};

type StoredUser = ManagedUser & {
  password: string;
};

export type UserInput = {
  name: string;
  email?: string;
  password: string;
  active: boolean;
};

const defaultUser: StoredUser = {
  id: 'footfellas-datasheets-user',
  name: 'datasheets',
  email: 'datasheets@footfellas.nl',
  password: 'datasheets',
  role: 'ADMIN',
  active: true,
};

export async function fetchUsers() {
  return readUsers().map(stripPassword);
}

export async function createUser(input: UserInput) {
  const users = readUsers();
  const normalizedName = normalizeIdentifier(input.name);
  const normalizedEmail = normalizeIdentifier(input.email ?? '');

  if (users.some((user) => normalizeIdentifier(user.name) === normalizedName || (normalizedEmail && normalizeIdentifier(user.email) === normalizedEmail))) {
    throw new Error('Gebruiker bestaat al.');
  }

  const user: StoredUser = {
    id: `user-${Date.now()}`,
    name: input.name,
    email: input.email ?? '',
    password: input.password,
    role: 'ADMIN',
    active: input.active,
  };

  writeUsers([...users, user]);
  return stripPassword(user);
}

export async function updateUser(id: string, input: Partial<UserInput>) {
  const users = readUsers();
  const existing = users.find((user) => user.id === id);

  if (!existing) {
    throw new Error('Gebruiker niet gevonden.');
  }

  const nextUser: StoredUser = {
    ...existing,
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.email !== undefined ? { email: input.email } : {}),
    ...(input.password ? { password: input.password } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
  };

  const nextUsers = users.map((user) => (user.id === id ? nextUser : user));

  if (!hasActiveAdmin(nextUsers)) {
    throw new Error('Er moet minimaal een actieve admin blijven.');
  }

  writeUsers(nextUsers);
  return stripPassword(nextUser);
}

export async function deleteUser(id: string) {
  const users = readUsers();
  const nextUsers = users.filter((user) => user.id !== id);

  if (nextUsers.length === users.length) {
    throw new Error('Gebruiker niet gevonden.');
  }

  if (!hasActiveAdmin(nextUsers)) {
    throw new Error('De laatste actieve admin kan niet verwijderd worden.');
  }

  writeUsers(nextUsers);
  return { ok: true };
}

export function authenticateUser(identifier: string, password: string) {
  const normalizedIdentifier = normalizeIdentifier(identifier);
  const user = readUsers().find(
    (item) =>
      item.active &&
      (normalizeIdentifier(item.name) === normalizedIdentifier || normalizeIdentifier(item.email) === normalizedIdentifier) &&
      item.password === password,
  );

  return user ? stripPassword(user) : null;
}

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(usersStorageKey);
    const parsed = raw ? (JSON.parse(raw) as StoredUser[]) : [];
    const users = parsed.length > 0 ? parsed : [defaultUser];

    if (!parsed.length) {
      writeUsers(users);
    }

    return users;
  } catch {
    writeUsers([defaultUser]);
    return [defaultUser];
  }
}

function writeUsers(users: StoredUser[]) {
  localStorage.setItem(usersStorageKey, JSON.stringify(users));
}

function stripPassword(user: StoredUser): ManagedUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
  };
}

function hasActiveAdmin(users: StoredUser[]) {
  return users.some((user) => user.role === 'ADMIN' && user.active);
}

function normalizeIdentifier(value: string) {
  return value.trim().toLowerCase();
}
