"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useHabitStore } from "@/store/useHabitStore";

export default function SocialPage() {
  const { fetchAll, getSocialStats, addFriend, followFriend, unfollowFriend, inviteFriendToChallenge, respondToInvite } =
    useHabitStore();
  const [name, setName] = useState("");
  const [challengeName, setChallengeName] = useState("7-Day Consistency Sprint");
  const [feedMode, setFeedMode] = useState<"all" | "friends">("all");
  const social = getSocialStats();
  const feedToShow = feedMode === "friends" ? social.friendFeed : social.feed;

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3"
      >
        <h2 className="text-lg font-semibold">Friends</h2>
        <form
          className="flex flex-col sm:flex-row gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            await addFriend(name);
            setName("");
          }}
        >
          <input
            className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700"
            placeholder="Add friend by name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500">Add</button>
        </form>
        <p className="text-sm text-zinc-400">
          {social.friends.length ? social.friends.join(", ") : "No friends added yet."}
        </p>
        {!!social.friends.length && (
          <div className="space-y-2">
            {social.friends.map((friend) => {
              const isFollowing = social.following.includes(friend);
              return (
                <div key={friend} className="flex items-center justify-between text-sm">
                  <span>{friend}</span>
                  <button
                    onClick={() => {
                      void (isFollowing ? unfollowFriend(friend) : followFriend(friend));
                    }}
                    className="px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600"
                  >
                    {isFollowing ? "Unfollow" : "Follow"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Public Feed</h3>
            <div className="flex gap-2 text-xs">
              <button
                onClick={() => setFeedMode("all")}
                className={`px-2 py-1 rounded ${feedMode === "all" ? "bg-indigo-600" : "bg-zinc-700"}`}
              >
                All
              </button>
              <button
                onClick={() => setFeedMode("friends")}
                className={`px-2 py-1 rounded ${feedMode === "friends" ? "bg-indigo-600" : "bg-zinc-700"}`}
              >
                Friends
              </button>
            </div>
          </div>
          {feedToShow.map((item) => (
            <div key={item.id} className="text-sm border border-zinc-800 rounded-lg p-3 bg-zinc-950">
              {item.text}
            </div>
          ))}
          {!feedToShow.length && <p className="text-sm text-zinc-500">No items in this feed mode yet.</p>}
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
          <h3 className="font-semibold">Leaderboards</h3>
          {social.leaderboard.map((entry, index) => (
            <div key={`${entry.name}-${index}`} className="flex items-center justify-between text-sm">
              <span>
                #{index + 1} {entry.name}
              </span>
              <span>{entry.score} XP</span>
            </div>
          ))}
        </div>
      </motion.section>

      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h3 className="font-semibold">Group Challenges</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-sm"
            value={challengeName}
            onChange={(e) => setChallengeName(e.target.value)}
            placeholder="Challenge name"
          />
          <button
            onClick={() => {
              if (!social.friends.length) return;
              void inviteFriendToChallenge(social.friends[0], challengeName);
            }}
            className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm"
          >
            Invite first friend
          </button>
        </div>
        {social.groupChallenges.map((challenge) => (
          <div key={challenge.id} className="text-sm">
            <p>{challenge.name}</p>
            <p className="text-zinc-400">
              Progress: {challenge.progress}/{challenge.goal}
            </p>
          </div>
        ))}
      </section>
      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h3 className="font-semibold">Challenge Invitations</h3>
        {social.invitations.length ? (
          social.invitations.map((invite) => (
            <div key={invite.id} className="text-sm border border-zinc-800 rounded-lg p-3 bg-zinc-950 space-y-2">
              <p>
                From: {invite.from} - {invite.challengeName}
              </p>
              <p className="text-zinc-400">Status: {invite.status}</p>
              {invite.status === "pending" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      void respondToInvite(invite.id, "accepted");
                    }}
                    className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => {
                      void respondToInvite(invite.id, "declined");
                    }}
                    className="px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600"
                  >
                    Decline
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <p className="text-sm text-zinc-500">No invitations yet. Invite a friend to start a group challenge.</p>
        )}
      </section>
    </div>
  );
}
