require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { Role, User } = require('./models');

const seedDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        // Create roles
        const roles = ['MANAGER', 'SUPPORT', 'USER'];

        for (const roleName of roles) {
            const existingRole = await Role.findOne({ name: roleName });
            if (!existingRole) {
                await Role.create({ name: roleName });
                console.log(`Created role: ${roleName}`);
            } else {
                console.log(`Role already exists: ${roleName}`);
            }
        }

        // Create default MANAGER user
        const managerRole = await Role.findOne({ name: 'MANAGER' });
        const existingManager = await User.findOne({ email: 'admin@example.com' });

        if (!existingManager) {
            await User.create({
                name: 'Admin Manager',
                email: 'admin@example.com',
                password: 'admin123',
                role: managerRole._id
            });
            console.log('Created default MANAGER user:');
            console.log('  Email: admin@example.com');
            console.log('  Password: admin123');
        } else {
            console.log('Default MANAGER user already exists');
        }

        console.log('\nDatabase seeding completed!');
        process.exit(0);
    } catch (error) {
        console.error('Seeding error:', error);
        process.exit(1);
    }
};

seedDatabase();
