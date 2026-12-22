import type { Request, Response } from "express";
import { CreateDeviceUseCase } from "../../application/use-cases/CreateDeviceUseCase.js";
import { GetDeviceByIdUseCase } from "../../application/use-cases/GetDeviceByIdQuery.js";
import { GetDeviceByCodeUseCase } from "../../application/use-cases/GetDeviceByCodeUseCase.js";
import { ListDevicesUseCase } from "../../application/use-cases/ListDevicesUseCase.js";
import {
  CreateDeviceRequestDto,
  GetDeviceByCodeRequestDto,
  GetDeviceByIdRequestDto,
  ListDevicesRequestDto,
} from "../../application/dto/Device.dto.js";
import { DeviceResponseMapper } from "./DeviceResponseMapper.js";

import { parsePagination, parseUuid } from "../../../../shared/presentation/http/requestValidation.js";

export class DeviceController {
  constructor(
    private readonly createDevice: CreateDeviceUseCase,
    private readonly getDeviceById: GetDeviceByIdUseCase,
    private readonly getDeviceByCode: GetDeviceByCodeUseCase,
    private readonly listDevices: ListDevicesUseCase,
  ) {}

  // POST /api/devices
  create = async (req: Request, res: Response): Promise<void> => {
    const { deviceCode, deviceId, name } = req.body ?? {};
    const code = deviceCode ?? deviceId;

    if (
      typeof code !== "string" ||
      !code.trim() ||
      [...code.trim()].length > 100 ||
      (deviceCode !== undefined && deviceId !== undefined &&
        (typeof deviceCode !== "string" || typeof deviceId !== "string" ||
          deviceCode.trim() !== deviceId.trim())) ||
      (name !== undefined && (typeof name !== "string" || [...name.trim()].length > 150))
    ) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "Provide a deviceCode of 1–100 characters and an optional name of up to 150 characters.",
      });
      return;
    }

    const dto: CreateDeviceRequestDto = {
      deviceCode: code.trim(),
      name: name?.trim(),
    };

    const device = await this.createDevice.execute(dto);
    if (!device) {
      res.status(409).json({
        error: "DEVICE_ALREADY_EXISTS",
        message: "Device code is already registered.",
      });
      return;
    }

    res.status(201).json({
      data: DeviceResponseMapper.toDto(device),
    });
  };

  // GET /api/devices/:id
  getById = async (req: Request, res: Response): Promise<void> => {
    const id = parseUuid(req.params.id);

    if (!id) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "Invalid device ID.",
      });
      return;
    }

    const dto: GetDeviceByIdRequestDto = {
      id,
    };

    const device = await this.getDeviceById.execute(dto.id);

    if (!device) {
      res.status(404).json({
        error: "DEVICE_NOT_FOUND",
        message: "Device not found.",
      });
      return;
    }

    res.status(200).json({
      data: DeviceResponseMapper.toDto(device),
    });
  };

  // GET /api/devices/code/:deviceCode
  getByCode = async (req: Request, res: Response): Promise<void> => {
    const deviceCode = req.params.deviceCode;

    if (typeof deviceCode !== "string" || !deviceCode.trim() || [...deviceCode.trim()].length > 100) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "Invalid device code.",
      });
      return;
    }

    const dto: GetDeviceByCodeRequestDto = {
      deviceCode: deviceCode.trim(),
    };

    const device = await this.getDeviceByCode.execute(dto.deviceCode);

    if (!device) {
      res.status(404).json({
        error: "DEVICE_NOT_FOUND",
        message: "Device not found.",
      });
      return;
    }

    res.status(200).json({
      data: DeviceResponseMapper.toDto(device),
    });
  };

  // GET /api/devices
  getAll = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);

    if (!pagination) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "Invalid pagination parameters.",
      });
      return;
    }

    const dto: ListDevicesRequestDto = pagination;

    const devices = await this.listDevices.execute(dto);

    res.status(200).json({
      data: devices.map(DeviceResponseMapper.toDto),
      pagination: {
        ...pagination,
        count: devices.length,
      },
    });
  };
}
