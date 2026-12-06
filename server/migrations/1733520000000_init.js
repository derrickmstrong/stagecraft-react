/* eslint-disable camelcase */

exports.shorthands = undefined;

/**
 * Initial schema for Stagecraft.
 *
 * Two users exist by design right now: the real (single) account, and a
 * seeded demo account used for the public /demo route — see
 * src/seed/seedDemo.ts. The schema is already multi-user-ready
 * (every application row is scoped by user_id) even though only two rows
 * are seeded today; that was a deliberate choice, not an accident.
 */
exports.up = (pgm) => {
  pgm.createTable('users', {
    id: 'id',
    email: { type: 'text', notNull: true, unique: true },
    password_hash: { type: 'text', notNull: true },
    is_demo: { type: 'boolean', notNull: true, default: false },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });

  pgm.createTable('applications', {
    id: 'id',
    user_id: {
      type: 'integer',
      notNull: true,
      references: 'users',
      onDelete: 'cascade',
    },
    company: { type: 'text', notNull: true },
    role: { type: 'text', notNull: true },
    status: {
      type: 'text',
      notNull: true,
      default: 'Applied',
    },
    date_applied: { type: 'date', notNull: true },
    interview_date: { type: 'date' },
    notes: { type: 'text' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });

  pgm.addConstraint('applications', 'applications_status_check', {
    check: "status in ('Applied', 'Phone Screen', 'Interview', 'Offer', 'Rejected')",
  });

  pgm.createIndex('applications', 'user_id');

  // Tracks which (application, kind) reminder emails have already been sent,
  // so the cron job never emails the same reminder twice.
  pgm.createTable('reminder_log', {
    id: 'id',
    application_id: {
      type: 'integer',
      notNull: true,
      references: 'applications',
      onDelete: 'cascade',
    },
    kind: { type: 'text', notNull: true }, // e.g. 'confirmation', 'interview_reminder'
    sent_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });

  pgm.addConstraint('reminder_log', 'reminder_log_unique_send', {
    unique: ['application_id', 'kind'],
  });
};

exports.down = (pgm) => {
  pgm.dropTable('reminder_log');
  pgm.dropTable('applications');
  pgm.dropTable('users');
};
