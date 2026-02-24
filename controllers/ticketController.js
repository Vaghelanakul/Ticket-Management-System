const { Ticket, TicketStatusLog, User } = require('../models');

const STATUS_ORDER = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const isValidTransition = (oldStatus, newStatus) => {
    const oldIndex = STATUS_ORDER.indexOf(oldStatus);
    const newIndex = STATUS_ORDER.indexOf(newStatus);
    return newIndex === oldIndex + 1;
};

const formatTicket = (ticket) => ({
    id: ticket._id,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    priority: ticket.priority,
    created_by: ticket.created_by ? {
        id: ticket.created_by._id,
        name: ticket.created_by.name,
        email: ticket.created_by.email,
        role: ticket.created_by.role ? {
            id: ticket.created_by.role._id,
            name: ticket.created_by.role.name
        } : null,
        created_at: ticket.created_by.created_at
    } : null,
    assigned_to: ticket.assigned_to ? {
        id: ticket.assigned_to._id,
        name: ticket.assigned_to.name,
        email: ticket.assigned_to.email,
        role: ticket.assigned_to.role ? {
            id: ticket.assigned_to.role._id,
            name: ticket.assigned_to.role.name
        } : null,
        created_at: ticket.assigned_to.created_at
    } : null,
    created_at: ticket.created_at
});

const createTicket = async (req, res) => {
    try {
        const { title, description, priority } = req.body;

        if (!title || title.length < 5) {
            return res.status(400).json({ message: 'Title must be at least 5 characters' });
        }

        if (!description || description.length < 10) {
            return res.status(400).json({ message: 'Description must be at least 10 characters' });
        }

        if (priority && !['LOW', 'MEDIUM', 'HIGH'].includes(priority)) {
            return res.status(400).json({ message: 'Priority must be LOW, MEDIUM, or HIGH' });
        }

        const ticket = new Ticket({
            title,
            description,
            priority: priority || 'MEDIUM',
            created_by: req.user._id
        });

        await ticket.save();
        await ticket.populate([
            { path: 'created_by', populate: { path: 'role' } },
            { path: 'assigned_to', populate: { path: 'role' } }
        ]);

        res.status(201).json(formatTicket(ticket));
    } catch (error) {
        console.error('Create ticket error:', error);
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: 'Internal server error' });
    }
};

const getTickets = async (req, res) => {
    try {
        let query = {};
        const userRole = req.user.role.name;

        if (userRole === 'USER') {
            query = { created_by: req.user._id };
        } else if (userRole === 'SUPPORT') {
            query = { assigned_to: req.user._id };
        }

        const tickets = await Ticket.find(query).populate([
            { path: 'created_by', populate: { path: 'role' } },
            { path: 'assigned_to', populate: { path: 'role' } }
        ]);

        res.json(tickets.map(formatTicket));
    } catch (error) {
        console.error('Get tickets error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const assignTicket = async (req, res) => {
    try {
        const { id } = req.params;
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ message: 'userId is required' });
        }

        const ticket = await Ticket.findById(id);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        const assignee = await User.findById(userId).populate('role');
        if (!assignee) {
            return res.status(404).json({ message: 'User to assign not found' });
        }

        if (assignee.role.name === 'USER') {
            return res.status(400).json({ message: 'Cannot assign ticket to a USER role' });
        }

        ticket.assigned_to = userId;
        await ticket.save();
        await ticket.populate([
            { path: 'created_by', populate: { path: 'role' } },
            { path: 'assigned_to', populate: { path: 'role' } }
        ]);

        res.json(formatTicket(ticket));
    } catch (error) {
        console.error('Assign ticket error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const updateTicketStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status || !STATUS_ORDER.includes(status)) {
            return res.status(400).json({ message: 'Invalid status. Must be OPEN, IN_PROGRESS, RESOLVED, or CLOSED' });
        }

        const ticket = await Ticket.findById(id);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        if (!isValidTransition(ticket.status, status)) {
            return res.status(400).json({
                message: `Invalid status transition. Can only transition from ${ticket.status} to ${STATUS_ORDER[STATUS_ORDER.indexOf(ticket.status) + 1] || 'none'}`
            });
        }

        const statusLog = new TicketStatusLog({
            ticket: ticket._id,
            old_status: ticket.status,
            new_status: status,
            changed_by: req.user._id
        });
        await statusLog.save();

        ticket.status = status;
        await ticket.save();
        await ticket.populate([
            { path: 'created_by', populate: { path: 'role' } },
            { path: 'assigned_to', populate: { path: 'role' } }
        ]);

        res.json(formatTicket(ticket));
    } catch (error) {
        console.error('Update ticket status error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const deleteTicket = async (req, res) => {
    try {
        const { id } = req.params;

        const ticket = await Ticket.findById(id);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        await Ticket.findByIdAndDelete(id);
        res.status(204).send();
    } catch (error) {
        console.error('Delete ticket error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports = {
    createTicket,
    getTickets,
    assignTicket,
    updateTicketStatus,
    deleteTicket
};
