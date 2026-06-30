import type { User } from '@repo/types';

interface Props {
  user: Pick<User, 'name' | 'avatar'>;
  size?: 'sm' | 'md';
}

export default function UserAvatar({ user, size = 'sm' }: Props) {
  const dim = size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs';
  if (user.avatar) {
    return <img src={user.avatar} alt={user.name} className={`${dim} rounded-full object-cover`} />;
  }
  return (
    <div className={`${dim} flex items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-600`}>
      {user.name[0].toUpperCase()}
    </div>
  );
}
