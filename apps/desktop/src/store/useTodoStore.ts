import { create } from "zustand";
import { createTodoStoreSlice, type TodoState } from "@todoo/core";
import * as api from "../api";

export const useTodoStore = create<TodoState>(createTodoStoreSlice(api));
