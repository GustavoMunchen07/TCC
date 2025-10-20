import { getUsers } from './api.js';

const USER_STORAGE_KEY = 'aneCortinasUser';

export function getCurrentUser() {
    const userJson = localStorage.getItem(USER_STORAGE_KEY);
    return userJson ? JSON.parse(userJson) : null;
}

export async function login(email, password, role = 'customer') {
    const users = await getUsers();
    const user = users.find(u => u.email === email && u.password === password && u.role === role);

    if (user) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
        return { success: true, user };
    } else {
        return { success: false, message: 'Email, senha ou perfil incorretos.' };
    }
}

export function logout() {
    localStorage.removeItem(USER_STORAGE_KEY);
}

export async function register(userData) {


    const users = await getUsers();
    const existingUser = users.find(u => u.email === userData.email);

    if (existingUser) {
        return { success: false, message: 'Este email já está cadastrado.' };
    }

    const newUser = {
        id: `user_${Date.now()}`,
        ...userData,
        role: 'customer'
    };
    

    console.log("Simulating registration. New user (not persisted):", newUser);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));
    
    return { success: true, user: newUser };
}
