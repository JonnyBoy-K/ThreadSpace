import PostDetailPageContent from "../../../../../../components/postDetailPageContent";

type PostDetailPageProps = {
  params: Promise<{
    channelName: string;
    postId: string;
  }>;
};

export default async function PostDetailPage({
  params,
}: PostDetailPageProps) {
  const { channelName, postId } = await params;

  return <PostDetailPageContent channelName={channelName} postId={postId} />;
}
