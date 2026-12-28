"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { saveFile } from "@/lib/api/client";
import {
  definitionList,
  reportKeys,
  reportsApi,
  type MetricDefinition,
  type ReportExport,
} from "@/lib/api/reports";
import { toast } from "@/lib/toast/toast-store";

export function useCatalogue() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: reportKeys.catalogue(propertyId),
    queryFn: () => reportsApi.catalogue(propertyId),
  });
}

export function useDefinitions() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: reportKeys.definitions(propertyId),
    queryFn: () => reportsApi.definitions(propertyId),
    select: (data) => {
      const list = definitionList(data);
      return new Map<string, MetricDefinition>(
        list.map((item) => [item.key, item]),
      );
    },
  });
}

export function definitionLabel(definition: MetricDefinition) {
  return (
    definition.label ?? definition.title ?? definition.name ?? definition.key
  );
}

export function exportFileName(item: ReportExport, filename: string | null) {
  return (
    filename ??
    item.fileName ??
    item.filename ??
    `${item.reference ?? item.id}.${item.format.toLowerCase()}`
  );
}

export function useDownloadExport() {
  const { propertyId } = useWorkspace();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (item: ReportExport) => {
      const file = await reportsApi.downloadExport(propertyId, item.id);
      const name = exportFileName(item, file.filename);
      saveFile(file.blob, name);
      return name;
    },
    onSuccess: (name) =>
      toast({ title: "Report downloaded", description: name }),
    onError: () =>
      client.invalidateQueries({ queryKey: reportKeys.exports(propertyId) }),
  });
}
