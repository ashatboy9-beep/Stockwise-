import React, { useState } from 'react';
import { Check, MessageSquare, Plus, Trash2, UserPlus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_PLATFORMS, PLATFORM_META } from '../lib/constants';
import type { MemberRole, PlatformId, TeamTask } from '../types';
import { PlatformIcon } from './PlatformIcon';

const ROLES: MemberRole[] = ['Owner', 'Admin', 'Editor', 'Reviewer', 'Viewer'];

const ROLE_PERMISSIONS: Record<MemberRole, string> = {
  Owner: 'Full workspace, billing, team & deletion rights',
  Admin: 'Manage members, channels, calendar & approvals',
  Editor: 'Create, edit, schedule & submit posts for review',
  Reviewer: 'Approve, request revisions & comment on drafts',
  Viewer: 'Read-only access to calendar, posts & analytics',
};

export const TeamView: React.FC = () => {
  const {
    teamMembers,
    inviteMember,
    updateMemberRole,
    removeMember,
    posts,
    addApprovalAction,
    tasks,
    createTask,
    updateTaskStatus,
    deleteTask,
  } = useApp();

  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<MemberRole>('Editor');

  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState(teamMembers[0]?.name || '');
  const [taskDue, setTaskDue] = useState(() => new Date().toISOString().slice(0, 10));
  const [taskPlatform, setTaskPlatform] = useState<PlatformId>('instagram');

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    inviteMember(inviteName, inviteEmail, inviteRole);
    setInviteName('');
    setInviteEmail('');
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    createTask(taskTitle, taskAssignee || teamMembers[0]?.name || 'Unassigned', taskDue, taskPlatform);
    setTaskTitle('');
  };

  const reviewQueue = posts.filter((p) => p.status === 'pending_approval' || p.approvalComments.length > 0);

  return (
    <div className="space-y-8">
      {/* Content Approval Workflow */}
      <section className="border border-[#E2DED6] bg-[#FCFBFA] p-6">
        <div className="mb-5">
          <h2 className="font-display text-2xl text-[#1A1918]">Content Approval Queue</h2>
          <p className="text-xs text-[#7B7872]">
            Review shared workspace drafts, leave editorial feedback, and approve or request revisions.
          </p>
        </div>

        {reviewQueue.length === 0 ? (
          <p className="text-sm text-[#7B7872] py-6">
            No posts are currently awaiting approval. Submit any post from the Post Creator to start a review trail.
          </p>
        ) : (
          <div className="space-y-4">
            {reviewQueue.map((post) => (
              <div key={post.id} className="border border-[#E2DED6] bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#8B6B43] capitalize">
                      {post.status.replace('_', ' ')} · Scheduled {post.scheduledDate} {post.scheduledTime}
                    </p>
                    <h3 className="mt-0.5 font-display text-lg text-[#1A1918]">{post.title}</h3>
                    <p className="text-xs text-[#7B7872]">By {post.authorName}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#5A5854]">
                    {post.platforms.map((p) => (
                      <PlatformIcon key={p} platform={p} className="w-3.5 h-3.5" />
                    ))}
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#5A5854] whitespace-pre-wrap">
                  {post.caption}
                </p>

                {post.approvalComments.length > 0 && (
                  <div className="border-t border-[#EFECE6] pt-3 space-y-2">
                    {post.approvalComments.map((c) => (
                      <div key={c.id} className="text-xs text-[#5A5854]">
                        <span className="font-medium text-[#1A1918]">{c.authorName}</span>{' '}
                        <span className="text-[#8B6B43] capitalize">({c.action.replace('_', ' ')})</span>:{' '}
                        {c.message}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#EFECE6]">
                  <input
                    type="text"
                    value={reviewNotes[post.id] || ''}
                    onChange={(e) =>
                      setReviewNotes((prev) => ({ ...prev, [post.id]: e.target.value }))
                    }
                    placeholder="Add review note or feedback..."
                    className="flex-1 px-3 py-2 text-xs bg-[#F7F5F0] border border-[#CBC5BA]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        addApprovalAction(post.id, 'comment', reviewNotes[post.id] || 'Comment added');
                        setReviewNotes((prev) => ({ ...prev, [post.id]: '' }));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-[#CBC5BA] hover:border-[#1A1918] cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3" /> Comment
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        addApprovalAction(
                          post.id,
                          'approved',
                          reviewNotes[post.id] || 'Approved for scheduling'
                        );
                        setReviewNotes((prev) => ({ ...prev, [post.id]: '' }));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-[#2F5D46] text-white cursor-pointer"
                    >
                      <Check className="w-3 h-3" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        addApprovalAction(
                          post.id,
                          'requested_changes',
                          reviewNotes[post.id] || 'Please refine caption copy'
                        );
                        setReviewNotes((prev) => ({ ...prev, [post.id]: '' }));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#9A3B32] border border-[#9A3B32]/30 cursor-pointer"
                    >
                      <X className="w-3 h-3" /> Request Changes
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Team Members + Invite */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 border border-[#E2DED6] bg-[#FCFBFA] p-6">
          <h2 className="font-display text-xl text-[#1A1918] mb-4">Team Members &amp; Roles</h2>
          <div className="divide-y divide-[#E2DED6]">
            {teamMembers.map((member) => (
              <div
                key={member.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-[#161615] text-[#F7F5F0] text-xs font-medium flex items-center justify-center shrink-0">
                    {member.avatarInitials}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#1A1918]">{member.name}</p>
                    <p className="text-xs text-[#7B7872]">
                      {member.email} · {member.status}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Role for ${member.name}`}
                    value={member.role}
                    onChange={(e) => updateMemberRole(member.id, e.target.value as MemberRole)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-[#CBC5BA]"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {member.role !== 'Owner' && (
                    <button
                      type="button"
                      onClick={() => removeMember(member.id)}
                      aria-label={`Remove ${member.name}`}
                      className="p-1.5 text-[#7B7872] hover:text-[#9A3B32] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-[#E2DED6] space-y-1.5 text-[11px] text-[#7B7872]">
            {ROLES.map((r) => (
              <p key={r}>
                <span className="font-medium text-[#1A1918]">{r}:</span> {ROLE_PERMISSIONS[r]}
              </p>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleInvite}
          className="lg:col-span-5 border border-[#E2DED6] bg-[#FCFBFA] p-6 space-y-4"
        >
          <div>
            <h2 className="font-display text-xl text-[#1A1918]">Invite Collaborator</h2>
            <p className="mt-1 text-xs text-[#7B7872]">
              Saved locally in this workspace. Automated invite emails require backend mail integration.
            </p>
          </div>
          <div>
            <label htmlFor="inv-name" className="block text-xs font-medium text-[#1A1918] mb-1">
              Full name
            </label>
            <input
              id="inv-name"
              type="text"
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Samira Patel"
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBC5BA]"
            />
          </div>
          <div>
            <label htmlFor="inv-email" className="block text-xs font-medium text-[#1A1918] mb-1">
              Email address
            </label>
            <input
              id="inv-email"
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="samira@agency.com"
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBC5BA]"
            />
          </div>
          <div>
            <label htmlFor="inv-role" className="block text-xs font-medium text-[#1A1918] mb-1">
              Role permission
            </label>
            <select
              id="inv-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as MemberRole)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBC5BA]"
            >
              {ROLES.filter((r) => r !== 'Owner').map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add Team Invitation
          </button>
        </form>
      </section>

      {/* Assigned Tasks */}
      <section className="border border-[#E2DED6] bg-[#FCFBFA] p-6 space-y-5">
        <h2 className="font-display text-xl text-[#1A1918]">Assigned Tasks</h2>
        <form onSubmit={handleCreateTask} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="New production task..."
            className="md:col-span-5 px-3 py-2 text-xs bg-white border border-[#CBC5BA]"
          />
          <select
            value={taskAssignee}
            onChange={(e) => setTaskAssignee(e.target.value)}
            className="md:col-span-2 px-2.5 py-2 text-xs bg-white border border-[#CBC5BA]"
          >
            {teamMembers.map((m) => (
              <option key={m.id} value={m.name}>
                {m.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={taskDue}
            onChange={(e) => setTaskDue(e.target.value)}
            className="md:col-span-2 px-2.5 py-2 text-xs font-mono bg-white border border-[#CBC5BA]"
          />
          <select
            value={taskPlatform}
            onChange={(e) => setTaskPlatform(e.target.value as PlatformId)}
            className="md:col-span-2 px-2.5 py-2 text-xs bg-white border border-[#CBC5BA]"
          >
            {ALL_PLATFORMS.map((id) => (
              <option key={id} value={id}>
                {PLATFORM_META[id].name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="md:col-span-1 inline-flex items-center justify-center gap-1 py-2 text-xs font-medium bg-[#161615] text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>

        <div className="divide-y divide-[#E2DED6]">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p
                  className={`text-sm ${
                    task.status === 'Completed'
                      ? 'line-through text-[#7B7872]'
                      : 'font-medium text-[#1A1918]'
                  }`}
                >
                  {task.title}
                </p>
                <p className="text-xs text-[#7B7872]">
                  {task.assigneeName} · Due <span className="font-mono">{task.dueDate}</span> ·{' '}
                  {PLATFORM_META[task.platform].name}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label={`Status for ${task.title}`}
                  value={task.status}
                  onChange={(e) =>
                    updateTaskStatus(task.id, e.target.value as TeamTask['status'])
                  }
                  className="px-2.5 py-1 text-xs bg-white border border-[#CBC5BA]"
                >
                  <option value="To Do">To Do</option>
                  <option value="In Review">In Review</option>
                  <option value="Completed">Completed</option>
                </select>
                <button
                  type="button"
                  onClick={() => deleteTask(task.id)}
                  aria-label={`Delete task ${task.title}`}
                  className="p-1 text-[#7B7872] hover:text-[#9A3B32] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
