alter table public.audit_log drop constraint audit_log_action_check;

alter table public.audit_log
  add constraint audit_log_action_check
  check (
    action in (
      'member.joined',
      'member.left',
      'member.removed',
      'member.role_changed',
      'ownership.transferred',
      'invitation.sent',
      'invitation.accepted',
      'invitation.declined',
      'invitation.revoked',
      'organization.updated',
      'subscription.created',
      'subscription.updated',
      'subscription.canceled'
    )
  );
