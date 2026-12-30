"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Plus, Search, Phone, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ClienteForm } from "@/components/clientes/cliente-form";
import {
  getClientes,
  deleteCliente,
} from "@/lib/queries/clientes";
import { formatWhatsApp, getWhatsAppUrl } from "@/lib/utils";
import type { Cliente } from "@/types/database";
import { normalizarTelefone, soDigitos } from "@/lib/formatos";
import { AvisoDemora, Esqueleto } from "@/components/ui/esqueleto";
import { useOcupado } from "@/lib/use-ocupado";

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);

  const { ocupado, executar } = useOcupado();

  const load = useCallback(async () => {
    try {
      const data = await getClientes();
      setClientes(data);
    } catch {
      toast.error("Erro ao carregar clientes");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Sem acento e com telefone em qualquer formato
  const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const termo = semAcento(search.trim());
  const telefone = /[a-z]/.test(termo) ? "" : normalizarTelefone(search);
  const filtered = clientes.filter(
    (c) =>
      semAcento(c.nome).includes(termo) ||
      (telefone !== "" && soDigitos(c.whatsapp).includes(telefone))
  );

  const handleDelete = async (id: string) => {
    try {
      await deleteCliente(id);
      setClientes((lista) => lista.filter((c) => c.id !== id));
      toast.success("Cliente removido com sucesso");
    } catch {
      toast.error("Erro ao remover cliente");
    }
  };

  const handleEdit = (cliente: Cliente) => {
    setEditingCliente(cliente);
    setFormOpen(true);
  };

  const handleFormClose = () => {
    setFormOpen(false);
    setEditingCliente(null);
    load();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Clientes</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isLoading
              ? "Carregando..."
              : `${clientes.length} cliente${clientes.length !== 1 ? "s" : ""} cadastrado${clientes.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)} className="w-full sm:w-auto">
          <Plus className="w-4 h-4" />
          Novo Cliente
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome ou WhatsApp..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>WhatsApp</TableHead>
              <TableHead>Cadastrado em</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 4 }).map((_, j) => (
                    <TableCell key={j}>
                      <Esqueleto className="h-4 w-3/4" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                  {search ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado ainda"}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((cliente) => (
                <TableRow
                  key={cliente.id}
                  aria-busy={ocupado(cliente.id)}
                  className={ocupado(cliente.id) ? "opacity-50 pointer-events-none" : undefined}
                >
                  <TableCell className="font-medium text-foreground">
                    <Link
                      href={`/clientes/${cliente.id}`}
                      className="hover:text-gold hover:underline transition-colors"
                    >
                      {cliente.nome}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {cliente.whatsapp ? (
                      <a
                        href={getWhatsAppUrl(cliente.whatsapp) ?? "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-emerald-400 hover:underline transition-colors group cursor-pointer"
                        title="Conversar no WhatsApp"
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-500/80 group-hover:text-emerald-400 transition-colors" />
                        <span>{formatWhatsApp(cliente.whatsapp)}</span>
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {new Date(cliente.criado_em).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(cliente)}
                        className="h-8 w-8"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remover cliente?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação não pode ser desfeita. O cliente{" "}
                              <strong className="text-foreground">{cliente.nome}</strong> será
                              permanentemente removido.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => executar(cliente.id, () => handleDelete(cliente.id))}>
                              Remover
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {isLoading && <AvisoDemora />}
      </div>

      {/* Form Modal */}
      <ClienteForm
        open={formOpen}
        onClose={handleFormClose}
        cliente={editingCliente}
      />
    </div>
  );
}
