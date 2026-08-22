'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useTransition } from 'react';
import type { Room } from '@/features/rooms/types';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

export interface FilterStaffOption {
  id: string;
  displayName: string;
}

interface FilterBarProps {
  rooms: Room[];
  staffs: FilterStaffOption[];
}

export function FilterBar({ rooms, staffs }: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const date = searchParams.get('date') ?? '';
  const roomId = searchParams.get('roomId') ?? '';
  const staffId = searchParams.get('staffId') ?? '';

  const update = useCallback(
    (key: string, value: string) => {
      startTransition(() => {
        const params = new URLSearchParams(searchParams.toString());
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
        const qs = params.toString();
        router.push(`/dashboard${qs ? `?${qs}` : ''}`);
      });
    },
    [router, searchParams],
  );

  return (
    <div className="flex flex-wrap items-end gap-3 border border-ink bg-ash p-3">
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Ngày</label>
        <Input type="date" value={date} onChange={(e) => update('date', e.target.value)} className="w-[10rem]" />
      </div>
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Phòng</label>
        <Select value={roomId} onChange={(e) => update('roomId', e.target.value)} className="w-[12rem]">
          <option value="">Tất cả phòng</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
              {room.deleted ? ' (đã xoá)' : ''}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Nhân viên</label>
        <Select value={staffId} onChange={(e) => update('staffId', e.target.value)} className="w-[12rem]">
          <option value="">Tất cả nhân viên</option>
          {staffs.map((staff) => (
            <option key={staff.id} value={staff.id}>
              {staff.displayName}
            </option>
          ))}
        </Select>
      </div>
      {isPending ? <span className="pb-1.5 font-mono text-xs text-grey">Đang lọc...</span> : null}
    </div>
  );
}
