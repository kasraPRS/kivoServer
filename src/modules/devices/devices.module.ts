import { db } from "../../db.js";
import { CreateDeviceUseCase } from "./application/use-cases/CreateDeviceUseCase.js";
import { GetDeviceByCodeUseCase } from "./application/use-cases/GetDeviceByCodeUseCase.js";
import { GetDeviceByIdUseCase } from "./application/use-cases/GetDeviceByIdQuery.js";
import { ListDevicesUseCase } from "./application/use-cases/ListDevicesUseCase.js";
import { PrismaDeviceRepository } from "./infrastructure/repositories/PrismaDeviceRepository.js";
import { DeviceController } from "./presentation/http/DeviceController.js";
import { createDeviceRouter } from "./presentation/http/DeviceRoutes.js";

const deviceRepository = new PrismaDeviceRepository(db.orm.public.Device);

const createDevice = new CreateDeviceUseCase(deviceRepository);
const getDeviceById = new GetDeviceByIdUseCase(deviceRepository);
const getDeviceByCode = new GetDeviceByCodeUseCase(deviceRepository);
const listDevices = new ListDevicesUseCase(deviceRepository);

const deviceController = new DeviceController(
  createDevice,
  getDeviceById,
  getDeviceByCode,
  listDevices,
);

export const deviceRouter = createDeviceRouter(deviceController);
