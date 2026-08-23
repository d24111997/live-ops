import { requirePageUser } from '@/features/auth/lib/guards';
import { PageHeader } from '@/components/layout/page-header';
import { RoomsPageView } from '@/features/rooms/components/rooms-page-view';
import { CreateRoomModal } from '@/features/rooms/components/create-room-modal';

export default async function RoomsPage() {
  await requirePageUser(['manager']);
  return (
    <>
      <PageHeader title="Phòng live" actions={<CreateRoomModal />} />
      <RoomsPageView />
    </>
  );
}
