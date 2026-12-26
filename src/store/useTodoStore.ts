import { create } from "zustand";
import { createTodoStoreSlice, type TodoState } from "../core";
import { repository } from "../storage";

export const useTodoStore = create<TodoState>(createTodoStoreSlice(repository));
