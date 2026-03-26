"use client";

import { use } from "react";

type ChannelDetailPageProps = {
  params: Promise<{
    channelName: string;
  }>;
};

export default function ChannelDetailPage({
  params,
}: ChannelDetailPageProps) {
  const { channelName } = use(params);
  void channelName;

  return <main className="min-h-screen" />;
}
