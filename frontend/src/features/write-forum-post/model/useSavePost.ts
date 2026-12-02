import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { createPost, forumKeys, updatePost, type ForumPostDto } from '@/entities/forum-post'

/** Publishes a new post, or saves changes to `postId`. */
export function useSavePost(postId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dto: ForumPostDto) =>
      postId === undefined ? createPost(dto) : updatePost(postId, dto),
    onSuccess: (post) => {
      toast.success(postId === undefined ? 'Post published' : 'Post updated')
      queryClient.setQueryData(forumKeys.detail(post.id), post)
      queryClient.invalidateQueries({ queryKey: forumKeys.lists })
    },
  })
}
