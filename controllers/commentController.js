const { TicketComment, Ticket } = require('../models');

const formatComment = (comment) => ({
    id: comment._id,
    comment: comment.comment,
    user: comment.user ? {
        id: comment.user._id,
        name: comment.user.name,
        email: comment.user.email,
        role: comment.user.role ? {
            id: comment.user.role._id,
            name: comment.user.role.name
        } : null,
        created_at: comment.user.created_at
    } : null,
    created_at: comment.created_at
});

const hasTicketAccess = (ticket, user) => {
    const role = user.role.name;

    if (role === 'MANAGER') return true;
    if (role === 'SUPPORT' && ticket.assigned_to && ticket.assigned_to.toString() === user._id.toString()) return true;
    if (role === 'USER' && ticket.created_by.toString() === user._id.toString()) return true;

    return false;
};

const addComment = async (req, res) => {
    try {
        const { id } = req.params;
        const { comment } = req.body;

        if (!comment) {
            return res.status(400).json({ message: 'Comment is required' });
        }

        const ticket = await Ticket.findById(id);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        if (!hasTicketAccess(ticket, req.user)) {
            return res.status(403).json({ message: 'Forbidden - No access to this ticket' });
        }

        const newComment = new TicketComment({
            ticket: id,
            user: req.user._id,
            comment
        });

        await newComment.save();
        await newComment.populate({ path: 'user', populate: { path: 'role' } });

        res.status(201).json(formatComment(newComment));
    } catch (error) {
        console.error('Add comment error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const getComments = async (req, res) => {
    try {
        const { id } = req.params;

        const ticket = await Ticket.findById(id);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        if (!hasTicketAccess(ticket, req.user)) {
            return res.status(403).json({ message: 'Forbidden - No access to this ticket' });
        }

        const comments = await TicketComment.find({ ticket: id })
            .populate({ path: 'user', populate: { path: 'role' } });

        res.json(comments.map(formatComment));
    } catch (error) {
        console.error('Get comments error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const updateComment = async (req, res) => {
    try {
        const { id } = req.params;
        const { comment } = req.body;

        if (!comment) {
            return res.status(400).json({ message: 'Comment is required' });
        }

        const existingComment = await TicketComment.findById(id).populate({ path: 'user', populate: { path: 'role' } });
        if (!existingComment) {
            return res.status(404).json({ message: 'Comment not found' });
        }

        const isManager = req.user.role.name === 'MANAGER';
        const isAuthor = existingComment.user._id.toString() === req.user._id.toString();

        if (!isManager && !isAuthor) {
            return res.status(403).json({ message: 'Forbidden - Only MANAGER or comment author can edit' });
        }

        existingComment.comment = comment;
        await existingComment.save();

        res.json(formatComment(existingComment));
    } catch (error) {
        console.error('Update comment error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const deleteComment = async (req, res) => {
    try {
        const { id } = req.params;

        const existingComment = await TicketComment.findById(id).populate({ path: 'user', populate: { path: 'role' } });
        if (!existingComment) {
            return res.status(404).json({ message: 'Comment not found' });
        }

        const isManager = req.user.role.name === 'MANAGER';
        const isAuthor = existingComment.user._id.toString() === req.user._id.toString();

        if (!isManager && !isAuthor) {
            return res.status(403).json({ message: 'Forbidden - Only MANAGER or comment author can delete' });
        }

        await TicketComment.findByIdAndDelete(id);
        res.status(204).send();
    } catch (error) {
        console.error('Delete comment error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports = {
    addComment,
    getComments,
    updateComment,
    deleteComment
};
