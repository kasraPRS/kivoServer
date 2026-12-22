export interface CreateDeviceRequestDto {
  deviceCode: string;
  name?: string;
}

export interface GetDeviceByIdRequestDto {
  id: string;
}

export interface GetDeviceByCodeRequestDto {
  deviceCode: string;
}

export interface ListDevicesRequestDto {
  skip: number;
  take: number;
}

export interface DeviceResponseDto {
  id: string;
  name: string | null;
  deviceCode: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}
