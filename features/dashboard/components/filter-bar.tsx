'use client';

import type { Room } from '@/features/rooms/types';
import type { DashboardRangeType } from '@/features/dashboard/types';
import { Select } from '@/components/ui/select';
export interface FilterStaffOption {
  id: string;
  displayName: string;
}

interface FilterBarProps {
  rooms: Room[];
  staffs: FilterStaffOption[];
  rangeType: DashboardRangeType;
  roomId: string;
  staffId: string;
  onRangeTypeChange: (value: DashboardRangeType) => void;
  onRoomIdChange: (value: string) => void;
  onStaffIdChange: (value: string) => void;
}

export function FilterBar({
  rooms,
  staffs,
  rangeType,
  roomId,
  staffId,
  onRangeTypeChange,
  onRoomIdChange,
  onStaffIdChange,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-end gap-3 border border-ink bg-ash p-3">
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Khoảng thời gian</label>
        <Select
          value={rangeType}
          onChange={(e) => onRangeTypeChange(e.target.value as DashboardRangeType)}
          className="w-[10rem]"
        >
          <option value="all">Tất cả</option>
          <option value="today">Hôm nay</option>
          <option value="week">Tuần này</option>
        </Select>
      </div>
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Phòng</label>
        <Select
          value={roomId}
          onChange={(e) => onRoomIdChange(e.target.value)}
          className="w-[12rem]"
        >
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
        <Select
          value={staffId}
          onChange={(e) => onStaffIdChange(e.target.value)}
          className="w-[12rem]"
        >
          <option value="">Tất cả nhân viên</option>
          {staffs.map((staff) => (
            <option key={staff.id} value={staff.id}>
              {staff.displayName}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}
