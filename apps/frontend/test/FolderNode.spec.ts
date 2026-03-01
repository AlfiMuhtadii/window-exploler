import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import FolderNode from "@/components/explorer/FolderNode.vue";
import type { FolderItem } from "@/types/api";

const folder: FolderItem = {
  id: 1,
  parentId: null,
  name: "Root",
  createdAt: "2026-02-26T00:00:00.000Z",
  updatedAt: "2026-02-26T00:00:00.000Z"
};

describe("FolderNode", () => {
  it("emits toggleExpand and select", async () => {
    const wrapper = mount(FolderNode, {
      props: {
        node: folder,
        depth: 0,
        selectedFolderId: null,
        expanded: new Set<number>(),
        childrenMap: new Map<number, FolderItem[]>(),
        loadingMap: new Map<number, boolean>(),
        errorMap: new Map<number, string | null>()
      }
    });

    await wrapper.find(".tree-toggle").trigger("click");
    await wrapper.find(".tree-label").trigger("click");

    expect(wrapper.emitted("toggleExpand")?.[0]).toEqual([folder]);
    expect(wrapper.emitted("select")?.[0]).toEqual([folder]);
  });

  it("shows selected style and skeleton when expanded+loading", () => {
    const wrapper = mount(FolderNode, {
      props: {
        node: folder,
        depth: 0,
        selectedFolderId: 1,
        expanded: new Set<number>([1]),
        childrenMap: new Map<number, FolderItem[]>(),
        loadingMap: new Map<number, boolean>([[1, true]]),
        errorMap: new Map<number, string | null>()
      }
    });

    expect(wrapper.find(".tree-label.is-selected").exists()).toBe(true);
    expect(wrapper.findAll(".tree-skeleton-row").length).toBeGreaterThan(0);
  });
});

