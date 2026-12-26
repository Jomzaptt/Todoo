import { create } from "zustand";
import { createTodoStoreSlice, type TodoState } from "@todoo/core";
import * as db from "../db";

export const useTodoStore = create<TodoState>(createTodoStoreSlice(db));
