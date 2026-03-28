import ChannelDetailPageContent from "../../../../components/channelDetailPageContent";

type ChannelDetailPageProps = {
  params: Promise<{
    channelName: string;
  }>;
};

export default async function ChannelDetailPage({
  params,
}: ChannelDetailPageProps) {
  const { channelName } = await params;

  return <ChannelDetailPageContent channelName={channelName} />;
}
