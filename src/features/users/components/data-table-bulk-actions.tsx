import { useState } from 'react'
import { type Table } from '@tanstack/react-table'
import { Trash2, UserX, UserCheck, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { sleep } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { DataTableBulkActions as BulkActionsToolbar } from '@/components/data-table'
import { type User } from '../data/schema'
import { UsersMultiDeleteDialog } from './users-multi-delete-dialog'

type DataTableBulkActionsProps<TData> = {
  table: Table<TData>
}

export function DataTableBulkActions<TData>({
  table,
}: DataTableBulkActionsProps<TData>) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const selectedRows = table.getFilteredSelectedRowModel().rows

  const handleBulkStatusChange = (status: 'active' | 'inactive') => {
    const selectedUsers = selectedRows.map((row) => row.original as User)
    toast.promise(sleep(2000), {
      loading: `${status === 'active' ? 'Ativando' : 'Desativando'} pessoas...`,
      success: () => {
        table.resetRowSelection()
        return `${selectedUsers.length} ${selectedUsers.length > 1 ? 'pessoas' : 'pessoa'} ${status === 'active' ? 'ativadas' : 'desativadas'}.`
      },
      error: `Erro ao ${status === 'active' ? 'ativar' : 'desativar'} pessoas.`,
    })
    table.resetRowSelection()
  }

  const handleBulkInvite = () => {
    const selectedUsers = selectedRows.map((row) => row.original as User)
    toast.promise(sleep(2000), {
      loading: 'Enviando convites...',
      success: () => {
        table.resetRowSelection()
        return `Convite enviado para ${selectedUsers.length} ${selectedUsers.length > 1 ? 'pessoas' : 'pessoa'}.`
      },
      error: 'Erro ao enviar convites',
    })
    table.resetRowSelection()
  }

  return (
    <>
      <BulkActionsToolbar table={table} entityName='pessoa'>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant='outline'
              size='icon'
              onClick={handleBulkInvite}
              className='size-8'
              aria-label='Convidar pessoas selecionadas'
              title='Convidar pessoas selecionadas'
            >
              <Mail />
              <span className='sr-only'>Convidar pessoas selecionadas</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Convidar pessoas selecionadas</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant='outline'
              size='icon'
              onClick={() => handleBulkStatusChange('active')}
              className='size-8'
              aria-label='Ativar pessoas selecionadas'
              title='Ativar pessoas selecionadas'
            >
              <UserCheck />
              <span className='sr-only'>Ativar pessoas selecionadas</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Ativar pessoas selecionadas</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant='outline'
              size='icon'
              onClick={() => handleBulkStatusChange('inactive')}
              className='size-8'
              aria-label='Desativar pessoas selecionadas'
              title='Desativar pessoas selecionadas'
            >
              <UserX />
              <span className='sr-only'>Desativar pessoas selecionadas</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Desativar pessoas selecionadas</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant='destructive'
              size='icon'
              onClick={() => setShowDeleteConfirm(true)}
              className='size-8'
              aria-label='Excluir pessoas selecionadas'
              title='Excluir pessoas selecionadas'
            >
              <Trash2 />
              <span className='sr-only'>Excluir pessoas selecionadas</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Excluir pessoas selecionadas</p>
          </TooltipContent>
        </Tooltip>
      </BulkActionsToolbar>

      <UsersMultiDeleteDialog
        table={table}
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
      />
    </>
  )
}
