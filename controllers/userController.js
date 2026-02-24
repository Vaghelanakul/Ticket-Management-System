const { User, Role } = require('../models');
const createUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password || !role) {
            return res.status(400).json({ message: 'Name, email, password, and role are required' });
        }

        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(400).json({ message: 'User with this email already exists' });
        }

        const roleDoc = await Role.findOne({ name: role.toUpperCase() });
        if (!roleDoc) {
            return res.status(400).json({ message: 'Invalid role. Must be MANAGER, SUPPORT, or USER' });
        }

        const user = new User({
            name,
            email: email.toLowerCase(),
            password,
            role: roleDoc._id
        });

        await user.save();
        await user.populate('role');

        res.status(201).json({
            id: user._id,
            name: user.name,
            email: user.email,
            role: {
                id: user.role._id,
                name: user.role.name
            },
            created_at: user.created_at
        });
    } catch (error) {
        console.error('Create user error:', error);
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: 'Internal server error' });
    }
};
const getUsers = async (req, res) => {
    try {
        const users = await User.find().populate('role');

        const formattedUsers = users.map(user => ({
            id: user._id,
            name: user.name,
            email: user.email,
            role: {
                id: user.role._id,
                name: user.role.name
            },
            created_at: user.created_at
        }));

        res.json(formattedUsers);
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports = { createUser, getUsers };
